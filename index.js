let firstCard = null;
let secondCard = null;

let lockBoard = false;
let isGameOver = false; // Prevents clicking after win/loss

let clicks = 0;
let matchedPairs = 0;
let totalPairs = 0;

let timer;
let timeLeft = 0;

let cardsArray = [];

const difficulties = {
  easy: {
    pairs: 4,
    time: 30
  },
  medium: {
    pairs: 6,
    time: 50
  },
  hard: {
    pairs: 9,
    time: 100
  }
};

$("#startBtn").click(startGame);

async function startGame() {
  resetStats();

  const difficulty = $("#difficulty").val();
  totalPairs = difficulties[difficulty].pairs;
  timeLeft = difficulties[difficulty].time;

  updateStatus();
  await loadPokemon();
  startTimer();
}

function resetStats() {
  clearInterval(timer);

  clicks = 0;
  matchedPairs = 0;
  firstCard = null;
  secondCard = null;
  lockBoard = false;
  isGameOver = false;

  $("#message").text("");
  $("#game_grid").empty();
}

function updateStatus() {
  $("#clicks").text(clicks);
  $("#matched").text(matchedPairs);
  $("#pairsLeft").text(totalPairs - matchedPairs); // Dynamic pairs left calculation
  $("#totalPairs").text(totalPairs);
  $("#timer").text(timeLeft);
}

async function loadPokemon() {
  const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1500");

  if (!response.ok) {
    throw new Error("Failed to load Pokemon.");
  }

  const data = await response.json();
  const pokemonList = data.results;
  let selected = [];

  while (selected.length < totalPairs) {
    let randomIndex = Math.floor(Math.random() * pokemonList.length);
    let pokemon = pokemonList[randomIndex];

    if (!selected.some(p => p.name === pokemon.name)) {
      selected.push(pokemon);
    }
  }

  cardsArray = [...selected, ...selected];
  shuffleCards();
  createCards();
}

function shuffleCards() {
  for (let i = cardsArray.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [cardsArray[i], cardsArray[j]] = [cardsArray[j], cardsArray[i]];
  }
}

function createCards() {
  $("#game_grid").empty();

  cardsArray.forEach((pokemon) => {
    const pokemonId = getPokemonId(pokemon.url);

    // Front face starts hidden using display: none to fix 3D browser clipping
    const card = $(`
      <div class="card" data-name="${pokemon.name}">
          <img 
              class="front_face"
              src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemonId}.png"
              style="display: none;"
          >
          <img 
              class="back_face"
              src="back.webp"
          >
      </div>
    `);

    card.click(flipCard);
    $("#game_grid").append(card);
  });
}

function getPokemonId(url) {
  const parts = url.split("/");
  return parts[parts.length - 2];
}

function flipCard() {
  if (isGameOver || lockBoard) return; 
  if ($(this).hasClass("flip") || $(this).hasClass("matched")) return;
  
  // Strict Rubric Rule: Explicitly do nothing if 2 cards are already open/processing
  if (firstCard && secondCard) return;
  if (firstCard && $(this).is(firstCard)) return;

  // Reveal current card using solid visibility states
  $(this).find(".back_face").hide();
  $(this).find(".front_face").show();
  $(this).addClass("flip");
  
  clicks++;
  updateStatus();

  if (!firstCard) {
    firstCard = $(this);
  } else {
    secondCard = $(this);
    lockBoard = true; // Temporary lock until evaluation finishes
    checkMatch();
  }
}

function checkMatch() {
  const match = firstCard.data("name") === secondCard.data("name");

  if (match) {
    firstCard.addClass("matched");
    secondCard.addClass("matched");

    matchedPairs++;
    updateStatus();

    firstCard = null;
    secondCard = null;
    lockBoard = false; 

    checkWin();
  } else {
    // If mismatch, display faces for 1 second, ignoring external clicks
    setTimeout(() => {
      if (firstCard) {
        firstCard.removeClass("flip");
        firstCard.find(".front_face").hide();
        firstCard.find(".back_face").show();
      }
      if (secondCard) {
        secondCard.removeClass("flip");
        secondCard.find(".front_face").hide();
        secondCard.find(".back_face").show();
      }

      firstCard = null;
      secondCard = null;
      lockBoard = false; 
    }, 1000);
  }
}

function startTimer() {
  clearInterval(timer);

  timer = setInterval(() => {
    timeLeft--;
    updateStatus();

    if (timeLeft <= 0) {
      clearInterval(timer);
      $("#message").text("Game Over!");
      isGameOver = true; 
      lockBoard = true;
    }
  }, 1000);
}

function checkWin() {
  if (totalPairs > 0 && matchedPairs === totalPairs) {
    clearInterval(timer);
    $("#message").text("You Win!");
    isGameOver = true; 
  }
}

$("#resetBtn").click(() => {
  startGame();
});

$("#themeBtn").click(() => {
  $("body").toggleClass("dark");
});

$("#powerBtn").click(() => {
  if (isGameOver) return;
  
  lockBoard = true;
  firstCard = null;
  secondCard = null;

  // Power Up Reveal
  $(".card").each(function () {
    $(this).find(".back_face").hide();
    $(this).find(".front_face").show();
    $(this).addClass("flip");
  });

  // Re-hide unmatched cards cleanly after 3 seconds
  setTimeout(() => {
    $(".card").each(function () {
      if (!$(this).hasClass("matched")) {
        $(this).removeClass("flip");
        $(this).find(".front_face").hide();
        $(this).find(".back_face").show();
      }
    });

    if (!isGameOver) {
      lockBoard = false;
    }
  }, 3000);
});

// Run automatically on initialization
startGame();