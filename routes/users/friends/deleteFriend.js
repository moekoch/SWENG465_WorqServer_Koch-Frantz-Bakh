const { ObjectId } = require('mongodb');
const { getDB } = require('../../services/database');

/**
 * @swagger
 * /api/friends/{id}:
 *   delete:
 *     summary: Delete a friend
 *     description: Deletes a friend by their ID
 *     tags: [Friend]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The database ID of the friend
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Friend deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Friend deleted successfully
 *       404:
 *         description: Friend not found
 *       500:
 *         description: Internal server error, failed to delete friend
 */
const deleteFriend = async (req, res) => {
    try {
        // get database
        const db = getDB();

        // get friends collection
        const friends = db.collection('friends');

        // delete the friend by ID
        const result = await friends.deleteOne({
            _id: new ObjectId(req.params.id)
        });

        // check if any document was deleted
        if (result.deletedCount === 0) {
            return res.status(404).json({
                error: 'Friend not found.'
            });
        }

        // send ok status and message of success
        res.status(200).json({message: 'Friend deleted successfully.'});
    } catch (error) {
        console.error('Error deleting friend:', error);
        res.status(500).json({error: 'Failed to delete friend.'});
    }
};

module.exports = deleteFriend;