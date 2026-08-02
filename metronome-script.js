const soundFiles = {
  Tick: "MetronomeRes/Tick.wav",
  Beep: "MetronomeRes/Beep.wav",
  Stick: "MetronomeRes/Stick.wav",
  Hat: "MetronomeRes/Hat.wav",
  Kick: "MetronomeRes/Kick.wav",
  Snare: "MetronomeRes/Snare.wav",
  Cowbell: "MetronomeRes/Cowbell.wav",
  Clown: "MetronomeRes/Clown.wav",
  Quack: "MetronomeRes/Quack.wav",
};

// Initialize audio related variables and call function to load sounds //
const soundList = Object.keys(soundFiles);
const audioCtx = new AudioContext();
const soundBuffers = {};
let activeSources = [];
loadSounds();

const Note1 = {
  name: "Note1",
  sound: "Tick",
  volume: 1.0,
  pitch: 1.4
};

const Note2 = {
  name: "Note2",
  sound: "Tick",
  volume: 0.8,
  pitch: 1.0
};

const Note3 = {
  name: "Note3",
  sound: "Tick",
  volume: 0.6,
  pitch: 0.8
};

// Load all sounds into buffer for immediate playback //
async function loadSounds()
{
  for (const [soundName, filePath] of Object.entries(soundFiles))
  {
    const response = await fetch(filePath);
    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    soundBuffers[soundName] = audioBuffer;
  }
}

// Play sounds, with stuff to allow us to stop scheduled sounds if we need to //
async function playNote(note, time = audioCtx.currentTime)
{
  const buffer = soundBuffers[note.sound];
  if (!buffer) return;
  if (audioCtx.state === "suspended") await audioCtx.resume();

  const source = audioCtx.createBufferSource();
  const gain = audioCtx.createGain();
  const startTime = Math.max(time, audioCtx.currentTime);

  source.buffer = buffer;
  source.playbackRate.value = note.pitch;
  gain.gain.value = note.volume;
  source.connect(gain);
  gain.connect(audioCtx.destination);
  activeSources.push(source);
  source.onended = () =>
  {
    activeSources = activeSources.filter((item) => item !== source);
  };
  source.start(startTime);
}

// Stop scheduled sounds when stopping the player //
function stopScheduledSounds()
{
  activeSources.forEach((source) => { try { source.stop(); } catch {}});
  activeSources = [];
}

// Sounds section (left panel) //
function setupSoundControls()
{
  const notes = [Note1, Note2, Note3];
  const soundControls = document.querySelectorAll(".sound-control");

  soundControls.forEach((control, index) =>
  {
    const note = notes[index];
    const pitchSlider = control.querySelector(".pitch-slider");
    const volumeSlider = control.querySelector(".volume-slider");
    const previousButton = control.querySelector(".sound-previous");
    const nextButton = control.querySelector(".sound-next");
    const soundName = control.querySelector(".sound-name");

    pitchSlider.value = note.pitch;
    volumeSlider.value = note.volume;
    soundName.textContent = note.sound;
    
    // Set up the event listeners for the controls, preview the new note only if the metronome is NOT playing already //
    pitchSlider.addEventListener("change", () =>
    {
      note.pitch = Number(pitchSlider.value);
      if (!isPlaying) playNote(note);
    });

    volumeSlider.addEventListener("change", () =>
    {
      note.volume = Number(volumeSlider.value);
      if (!isPlaying) playNote(note);
    });
    
    previousButton.addEventListener("pointerdown", (event) =>
    {
    	if (event.button !== 0) return;
      changeNoteSound(note, soundName, -1);
      if (!isPlaying) playNote(note);
    });

    nextButton.addEventListener("pointerdown", (event) =>
    {
    	if (event.button !== 0) return;
      changeNoteSound(note, soundName, 1);
      if (!isPlaying) playNote(note);
    });
  });
}

function changeNoteSound(note, soundName, direction)
{
  const currentIndex = soundList.indexOf(note.sound);
  const nextIndex = (currentIndex + direction + soundList.length) % soundList.length;

  note.sound = soundList[nextIndex];
  soundName.textContent = note.sound;
}

// Main controls //
let isPlaying = false;

let timeBeats = 4;
let timeDiv = 4;
let currentBeat = 1;
let tempo = 120;

let subdivisionName = "quarter";
let subdivisionOffsets = [];

let schedulerTimer = null;
let nextNoteTime = 0;
let playSessionId = 0;

let isCountingIn = false;
let countEach = false;
let countInBeat = 1;
let completedBars = 0;

const lookahead = 25;
const scheduleAheadTime = 0.08;

let tapTimes = [];
let lastTapTime = 0;
let tapResetTimer = null;

function setupMainControls()
{
  const startButton = document.querySelector(".start-button");
  const beatCount = document.querySelector(".beat-count");
  const topSignature = document.getElementById("topSignature");
  const bottomSignature = document.getElementById("bottomSignature");
  const timeBeatsDown = document.querySelector(".time-beats-down");
  const timeBeatsUp = document.querySelector(".time-beats-up");
  const timeDivDown = document.querySelector(".time-div-down");
  const timeDivUp = document.querySelector(".time-div-up");
  const mainTempoSlider = document.querySelector(".main-tempo-slider");
  const mainTempoValue = document.querySelector(".main-tempo-value");
  const mainTempoDown = document.querySelector(".main-tempo-down");
  const mainTempoUp = document.querySelector(".main-tempo-up");
  const tapButton = document.querySelector(".tap-button");

// Note that most events are "pointerdown" rather than "clicked" for immediate response //
document.addEventListener("keydown", (event) =>
{
  if (event.code === "Space")
  {
    event.preventDefault();
    if (isPlaying) stopMetronome();
    else startMetronome();
  }
});

  startButton.addEventListener("pointerdown", (event) =>
  {
  	if (event.button !== 0) return;
    if (isPlaying) stopMetronome();
    else startMetronome();
  });

  timeBeatsDown.addEventListener("pointerdown", (event) =>
  {
  	if (event.button !== 0) return;
    timeBeats = clampValue(timeBeats - 1, 1, 32);
    topSignature.textContent = timeBeats;

    if (currentBeat > timeBeats) currentBeat = 1;
    if (!isPlaying) beatCount.textContent = "";
  });

  timeBeatsUp.addEventListener("pointerdown", (event) =>
  {
  	if (event.button !== 0) return;
    timeBeats = clampValue(timeBeats + 1, 1, 32);
    topSignature.textContent = timeBeats;
  });

  timeDivDown.addEventListener("pointerdown", (event) =>
  {
		if (event.button !== 0) return;
    if (timeDiv > 1)
    {
      timeDiv = timeDiv / 2;
      bottomSignature.textContent = timeDiv;
    }
  });

  timeDivUp.addEventListener("pointerdown", (event) =>
  {
  	if (event.button !== 0) return;
    if (timeDiv < 32)
    {
      timeDiv = timeDiv * 2;
      bottomSignature.textContent = timeDiv;
    }
  });

  setupSliderValuePair(
    mainTempoSlider,
    mainTempoValue,
    () => tempo,
    (newValue) => { setTempo(newValue); },
    30,
    300
  );

  setupTextStepper(
    mainTempoValue,
    mainTempoDown,
    mainTempoUp,
    () => tempo,
    (newValue) => { setTempo(newValue); },
    30,
    300
  );

  setupNoteTypeControls();
  setupTapTempo(tapButton);
}

function setTempo(newTempo)
{
  tempo = Math.round(clampValue(newTempo, 30, 300));
  document.querySelector(".main-tempo-slider").value = tempo;
	document.querySelector(".main-tempo-value").value = tempo;
}

function setupNoteTypeControls()
{
  const noteTypeButtons = document.querySelectorAll(".note-type-button");

  const noteTypes = [
    { name: "quarter", offsets: [] },
    { name: "eighth", offsets: [0.5] },
    { name: "sixteenth", offsets: [0.25, 0.5, 0.75] },
    { name: "triplet", offsets: [1 / 3, 2 / 3] },
    { name: "swing", offsets: [2 / 3] }
  ];

  noteTypeButtons.forEach((button, index) =>
  {
    button.addEventListener("pointerdown", (event) =>
    {
    	if (event.button !== 0) return;
      selectNoteType(button, noteTypes[index].name, noteTypes[index].offsets);
    });
  });
}

function selectNoteType(button, name, offsets)
{
  const noteTypeButtons = document.querySelectorAll(".note-type-button");

  noteTypeButtons.forEach((item) =>
  {
    item.classList.remove("selected");
  });

  button.classList.add("selected");

  subdivisionName = name;
  subdivisionOffsets = offsets;
}

async function startMetronome()
{
  isPlaying = true;
  playSessionId++;

  updateStartButton();

  currentBeat = 1;
  completedBars = 0;

  if (TSon)
  {
    setTempo(TSstart);
    isCountingIn = TScountin > 0;
    countInBeat = 1;
  }
  else
  {
    isCountingIn = false;
  }

  if (audioCtx.state === "suspended") await audioCtx.resume();
  if (!isPlaying) return;

  nextNoteTime = audioCtx.currentTime + 0.05;
  schedulerTimer = setInterval(scheduler, lookahead);
  scheduler();
}

function stopMetronome()
{
  isPlaying = false;
  playSessionId++;

  clearInterval(schedulerTimer);
  schedulerTimer = null;

  stopScheduledSounds();

  currentBeat = 1;
  countInBeat = 1;
  completedBars = 0;
  isCountingIn = false;

  const beatCount = document.querySelector(".beat-count");
  beatCount.textContent = "";

  updateStartButton();
}

function updateStartButton()
{
  const startButton = document.querySelector(".start-button");
  const tsBarsStepper = document.querySelector(".ts-bars-stepper");

  if (isPlaying)
  {
  	tsBarsStepper.classList.add("show-progress");
    startButton.textContent = "STOP";
    startButton.classList.add("playing");
  }
  else
  {
  	tsBarsStepper.classList.remove("show-progress");
    startButton.textContent = "START";
    startButton.classList.remove("playing");
  }
}

function scheduler()
{
  while (isPlaying && nextNoteTime < audioCtx.currentTime + scheduleAheadTime)
  {
    if (TSon && isCountingIn) scheduleCountInBeat();
    else scheduleRegularBeat();
  }
}

function scheduleCountInBeat()
{
  playNote(Note3, nextNoteTime);
  scheduleBeatDisplay(countInBeat, nextNoteTime);
  nextNoteTime += getBeatInterval();
  countInBeat++;
  const tsCurrentBar = document.querySelector(".ts-current-bar");
  
  tsCurrentBar.textContent = 0;

  if (countInBeat > TScountin)
  {
    isCountingIn = false;
    countInBeat = 1;
    currentBeat = 1;
    completedBars = 0;
  }
}

function scheduleRegularBeat()
{
  if (currentBeat === 1) playNote(Note1, nextNoteTime);
  else playNote(Note2, nextNoteTime);

  scheduleBeatDisplay(currentBeat, nextNoteTime);
  scheduleSubdivisions(nextNoteTime);
  const interval = getBeatInterval();
  nextNoteTime += interval;

  if (currentBeat >= timeBeats)
  {
    currentBeat = 1;
    if (TSon) updateTempoShiftAfterBar();
  }
  else currentBeat++;
}

function scheduleSubdivisions(beatTime)
{
  const interval = getBeatInterval();

  subdivisionOffsets.forEach((offset) =>
  {
    playNote(Note3, beatTime + (interval * offset));
  });
}

function scheduleBeatDisplay(beatNumber, time)
{
  const beatCount = document.querySelector(".beat-count");
  const sessionId = playSessionId;
  const delay = Math.max(0, (time - audioCtx.currentTime) * 1000);
	const tsCurrentBar = document.querySelector(".ts-current-bar");
	
  setTimeout(() =>
  {
    if (isPlaying && sessionId === playSessionId) 
    {
    	if (beatNumber === 1 && !isCountingIn)
    	{
    		tsCurrentBar.textContent = completedBars + 1
    	}
    	beatCount.textContent = beatNumber;
    }
  }, delay);
}

function getBeatInterval()
{
  return (60 / tempo) * (4 / timeDiv);
}

function updateTempoShiftAfterBar()
{
  completedBars++;
  if (completedBars < TSbars) return;

  completedBars = 0;

  const oldTempo = tempo;
  let newTempo = tempo;

  if (tempo < TSend)
  {
    newTempo = Math.min(tempo + TSincrease, TSend);
  }
  else if (tempo > TSend)
  {
    newTempo = Math.max(tempo - TSincrease, TSend);
  }

  if (newTempo === oldTempo) return;

  setTempo(newTempo);

  if (countEach)
  {
    isCountingIn = true;
    countInBeat = 1;
    currentBeat = 1;
  }
}

function setupTapTempo(tapButton)
{
  tapButton.addEventListener("pointerdown", (event) =>
  {
  	if (event.button !== 0) return;
    tapTempo();
  });
}

function tapTempo()
{
  const tapButton = document.querySelector(".tap-button");
  const currentTapTime = performance.now();

  if (lastTapTime !== 0)
  {
    const secondsBetweenTaps = (currentTapTime - lastTapTime) / 1000;

    if (secondsBetweenTaps < 2)
    {
      tapTimes.push(secondsBetweenTaps);
      if (tapTimes.length > 4) tapTimes.shift();
      const averageTapTime = tapTimes.reduce((total, value) => total + value, 0) / tapTimes.length;
      const newTempo = 60 / averageTapTime;
      setTempo(newTempo);
    }
    else
    {
      tapTimes = [];
    }
  }

  lastTapTime = currentTapTime;
  tapButton.classList.add("tapping");

  clearTimeout(tapResetTimer);

  tapResetTimer = setTimeout(() =>
  {
    resetTapTempo();
  }, 2000);
}

function resetTapTempo()
{
  const tapButton = document.querySelector(".tap-button");

  tapTimes = [];
  lastTapTime = 0;
  tapButton.classList.remove("tapping");
}

// Tempo shift section (right panel) //

let TSon = false;
let TSstart = 120;
let TSend = 170;
let TSbars = 4;
let TSincrease = 5;
let TScountin = 4;

function clampValue(value, min, max)
{
  value = Number(value);
  if (Number.isNaN(value)) value = min;
  if (value < min) value = min;
  if (value > max) value = max;
  return value;
}

function setupSliderValuePair(slider, textBox, getVariable, setVariable, min, max)
{
  slider.value = getVariable();
  textBox.value = getVariable();

  slider.addEventListener("input", () =>
  {
    const newValue = clampValue(slider.value, min, max);
    setVariable(newValue);
    slider.value = getVariable();
    textBox.value = getVariable();
  });

  textBox.addEventListener("change", () =>
  {
    const newValue = clampValue(textBox.value, min, max);
    setVariable(newValue);
    slider.value = getVariable();
    textBox.value = getVariable();
  });
}

function setupTextStepper(textBox, downButton, upButton, getVariable, setVariable, min, max)
{
  textBox.value = getVariable();

  textBox.addEventListener("change", () =>
  {
    const newValue = clampValue(textBox.value, min, max);
    setVariable(newValue);
    textBox.value = getVariable();
  });

  downButton.addEventListener("pointerdown", (event) =>
  {
    const newValue = clampValue(getVariable() - 1, min, max);
    setVariable(newValue);
    textBox.value = getVariable();
  });

  upButton.addEventListener("pointerdown", (event) =>
  {
    const newValue = clampValue(getVariable() + 1, min, max);
    setVariable(newValue);
    textBox.value = getVariable();
  });
}

function setupTempoShiftControls()
{
  const startSlider = document.querySelector(".ts-start-slider");
  const startValue = document.querySelector(".ts-start-value");
  const startDown = document.querySelector(".ts-start-down");
  const startUp = document.querySelector(".ts-start-up");

  const endSlider = document.querySelector(".ts-end-slider");
  const endValue = document.querySelector(".ts-end-value");
  const endDown = document.querySelector(".ts-end-down");
  const endUp = document.querySelector(".ts-end-up");

  const barsValue = document.querySelector(".ts-bars-value");
  const barsDown = document.querySelector(".ts-bars-down");
  const barsUp = document.querySelector(".ts-bars-up");

  const increaseValue = document.querySelector(".ts-increase-value");
  const increaseDown = document.querySelector(".ts-increase-down");
  const increaseUp = document.querySelector(".ts-increase-up");

  const countinValue = document.querySelector(".ts-countin-value");
  const countinDown = document.querySelector(".ts-countin-down");
  const countinUp = document.querySelector(".ts-countin-up");

  const countEachCheckbox = document.querySelector(".count-checkbox");

  setupSliderValuePair(
    startSlider,
    startValue,
    () => TSstart,
    (newValue) =>
    {
      TSstart = Math.round(newValue);
    },
    30,
    300
  );

  setupTextStepper(
    startValue,
    startDown,
    startUp,
    () => TSstart,
    (newValue) =>
    {
      TSstart = Math.round(newValue);
      startSlider.value = TSstart;
    },
    30,
    300
  );

  setupSliderValuePair(
    endSlider,
    endValue,
    () => TSend,
    (newValue) =>
    {
      TSend = Math.round(newValue);
    },
    30,
    300
  );

  setupTextStepper(
    endValue,
    endDown,
    endUp,
    () => TSend,
    (newValue) =>
    {
      TSend = Math.round(newValue);
      endSlider.value = TSend;
    },
    30,
    300
  );

  setupTextStepper(
    barsValue,
    barsDown,
    barsUp,
    () => TSbars,
    (newValue) =>
    {
      TSbars = Math.round(newValue);
    },
    1,
    99
  );

  setupTextStepper(
    increaseValue,
    increaseDown,
    increaseUp,
    () => TSincrease,
    (newValue) =>
    {
      TSincrease = Math.round(newValue);
    },
    1,
    99
  );

  setupTextStepper(
    countinValue,
    countinDown,
    countinUp,
    () => TScountin,
    (newValue) =>
    {
      TScountin = Math.round(newValue);
    },
    0,
    99
  );

	countEachCheckbox.addEventListener("change", () =>
	{
	  countEach = countEachCheckbox.checked;
	});
}

// START PANEL SECTION //

function togglePanel(id)
{
  const panel = document.getElementById(id);
  panel.classList.toggle("collapsed");

  if (id === "rightPanel")
  {
    TSon = !panel.classList.contains("collapsed");
    if (isPlaying && TSon) restartTempoShift();
  }
}

// START SETUP SECTION //

setupSoundControls();
setupMainControls();
setupTempoShiftControls();