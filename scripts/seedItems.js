// seed item images, it updates an item if its imageKey already exists
require('dotenv').config();
const { connectDB, getDB } = require('../services/database');

// one entry per item image in the apps (imageKey = image filename without .png)
// (price 0 = free starter decor that every user already owns)
const ITEMS = [
    { name: 'Seagrass Planter', imageKey: 'seagrassPlanter', price: 0 },
    { name: 'Sand Castle', imageKey: 'sandCastle', price: 100 },
    { name: 'Book Stack', imageKey: 'bookStack', price: 150 },
    { name: 'Kelp Cluster', imageKey: 'kelpCluster', price: 150 },
    { name: 'Coral Garden', imageKey: 'coralGarden', price: 200 },
    { name: 'Pearl Clam', imageKey: 'pearlClam', price: 250 },
    { name: 'Reef Rug', imageKey: 'reefRug', price: 250 },
    { name: 'Bubble Lamp', imageKey: 'bubbleLamp', price: 300 },
    { name: 'Shell Chair', imageKey: 'shellChair', price: 350 },
    { name: 'Stone Arch', imageKey: 'stoneArch', price: 400 },
    { name: 'Treasure Chest', imageKey: 'treasureChest', price: 500 },
    { name: 'Headphones', imageKey: 'headphones', price: 500 },
];

async function seed() {
    await connectDB();
    const items = getDB().collection('items');

    for (const item of ITEMS) {
        // update the item if it exists, otherwise create it
        await items.updateOne({ imageKey: item.imageKey }, { $set: item }, { upsert: true });
        console.log(`Saved ${item.name}`);
    }

    process.exit(0);
}

seed().catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
});