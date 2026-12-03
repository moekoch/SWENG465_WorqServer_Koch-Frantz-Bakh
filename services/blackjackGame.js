const { randomInt, randomUUID } = require("node:crypto")

const SUITS = [
  ["C", "Clubs"],
  ["D", "Diamonds"],
  ["H", "Hearts"],
  ["S", "Spades"],
]
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]

function createDeck() {
  const deck = SUITS.flatMap(([suit, suitName]) =>
    RANKS.map((rank) => ({
      code: `${rank}${suit}`,
      rank,
      suit: suitName,
    })),
  )

  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1)
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }

  return deck
}

function scoreHand(hand) {
  let score = 0
  let aces = 0

  for (const card of hand) {
    if (card.rank === "A") {
      score += 11
      aces += 1
    } else {
      score += ["J", "Q", "K"].includes(card.rank)
        ? 10
        : Number(card.rank)
    }
  }

  while (score > 21 && aces > 0) {
    score -= 10
    aces -= 1
  }

  return score
}

function isNatural(hand) {
  return hand.length === 2 && scoreHand(hand) === 21
}

function draw(game, hand) {
  const card = game.deck.pop()
  if (card) hand.push(card)
  return card
}

function finishGame(game) {
  const dealerNatural = isNatural(game.dealerHand)
  const anyoneStillIn = game.players.some((player) => !player.bust)

  if (!dealerNatural && anyoneStillIn) {
    while (scoreHand(game.dealerHand) < 17 && game.deck.length > 0) {
      draw(game, game.dealerHand)
    }
  }

  const dealerScore = scoreHand(game.dealerHand)

  for (const player of game.players) {
    const playerScore = scoreHand(player.hand)

    if (player.bust || (dealerNatural && !player.natural)) {
      player.outcome = "lost"
    } else if (dealerNatural && player.natural) {
      player.outcome = "draw"
    } else if (
      player.natural ||
      dealerScore > 21 ||
      playerScore > dealerScore
    ) {
      player.outcome = "win"
    } else if (playerScore === dealerScore) {
      player.outcome = "draw"
    } else {
      player.outcome = "lost"
    }
  }

  game.status = "finished"
  game.turnUserId = null
}

function advanceTurn(game, currentUserId) {
  const currentIndex = game.players.findIndex(
    (player) => player.id === currentUserId,
  )
  if (currentIndex === -1) throw new Error("Player is not in this game.")

  for (let offset = 1; offset <= game.players.length; offset += 1) {
    const index = (currentIndex + offset) % game.players.length
    const nextPlayer = game.players[index]

    if (!nextPlayer.stood && !nextPlayer.bust) {
      game.turnUserId = nextPlayer.id
      return
    }
  }

  finishGame(game)
}

function createBlackjackGame(firstUser, secondUser) {
  if (
    !firstUser?.id ||
    !secondUser?.id ||
    String(firstUser.id) === String(secondUser.id)
  ) {
    throw new Error("A Blackjack game requires two different players.")
  }

  const game = {
    id: randomUUID(),
    status: "playing",
    turnUserId: null,
    deck: createDeck(),
    dealerHand: [],
    players: [firstUser, secondUser].map((user) => ({
      id: String(user.id),
      username: user.username,
      avatarKey: user.avatarKey,
      hand: [],
      stood: false,
      bust: false,
      natural: false,
      outcome: null,
    })),
  }

  for (let round = 0; round < 2; round += 1) {
    for (const player of game.players) draw(game, player.hand)
    draw(game, game.dealerHand)
  }

  for (const player of game.players) {
    player.natural = isNatural(player.hand)
    player.stood = player.natural
  }

  if (isNatural(game.dealerHand) || game.players.every((player) => player.stood)) {
    finishGame(game)
  } else {
    const activePlayers = game.players.filter((player) => !player.stood)
    game.turnUserId = activePlayers[randomInt(activePlayers.length)].id
  }

  return game
}

function applyBlackjackAction(game, userId, action) {
  const playerId = String(userId)
  const player = game.players.find((entry) => entry.id === playerId)

  if (!player) throw new Error("Player is not in this game.")
  if (game.status !== "playing") throw new Error("This hand is already finished.")
  if (game.turnUserId !== playerId) throw new Error("It is not your turn.")
  if (action !== "hit" && action !== "stand") {
    throw new Error("Unknown Blackjack action.")
  }

  if (action === "hit") {
    const card = draw(game, player.hand)

    if (!card || scoreHand(player.hand) >= 21) {
      player.bust = scoreHand(player.hand) > 21
      player.stood = true
    }
  } else {
    player.stood = true
  }

  advanceTurn(game, playerId)
  return game
}

function forfeitBlackjackGame(game, userId) {
  const playerId = String(userId)
  const player = game.players.find((entry) => entry.id === playerId)
  if (!player) throw new Error("Player is not in this game.")
  if (game.status !== "playing") return game

  const opponent = game.players.find((entry) => entry.id !== playerId)
  player.outcome = "loss"
  opponent.outcome = "win"
  game.status = "finished"
  game.turnUserId = null
  return game
}

function resultMessage(player, opponent) {
  const ownResult =
    player.outcome === "win"
      ? "You win!"
      : player.outcome === "loss"
        ? "The dealer wins."
        : "It’s a tie."
  const opponentScore = scoreHand(opponent.hand)
  let opponentResult

  if (opponent.bust) {
    opponentResult = `${opponent.username} busted with ${opponentScore}.`
  } else if (opponent.outcome === "win") {
    opponentResult = `${opponent.username} also won with ${opponentScore}.`
  } else if (opponent.outcome === "draw") {
    opponentResult = `${opponent.username} tied with ${opponentScore}.`
  } else {
    opponentResult = `${opponent.username} lost with ${opponentScore}.`
  }

  return `${ownResult} ${opponentResult}`
}

function blackjackStateFor(game, userId) {
  const playerId = String(userId)
  const player = game.players.find((entry) => entry.id === playerId)
  const opponent = game.players.find((entry) => entry.id !== playerId)

  if (!player || !opponent) throw new Error("Player is not in this game.")

  const currentPlayer = game.players.find(
    (entry) => entry.id === game.turnUserId,
  )

  return {
    selfId: player.id,
    turnUserId: game.turnUserId,
    isYourTurn: game.status === "playing" && game.turnUserId === player.id,
    status: game.status,
    hand: player.hand,
    // Never send the dealer's hole card until the hand is finished.
    dealerHand:
      game.status === "finished"
        ? game.dealerHand
        : [game.dealerHand[0], { hidden: true }],
    opponent: {
      id: opponent.id,
      username: opponent.username,
      avatarKey: opponent.avatarKey,
      cardCount: opponent.hand.length,
      stood: opponent.stood,
      result: opponent.outcome,
      ...(game.status === "finished"
        ? {
            hand: opponent.hand,
            score: scoreHand(opponent.hand),
          }
        : {}),
    },
    outcome: player.outcome,
    message:
      game.status === "finished"
        ? resultMessage(player, opponent)
        : game.turnUserId === player.id
          ? "Your turn. Hit or stand?"
          : `${currentPlayer.username} is playing.`,
  }
}

module.exports = {
  applyBlackjackAction,
  blackjackStateFor,
  createBlackjackGame,
  forfeitBlackjackGame,
  scoreHand,
}