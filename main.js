(function slotMotionMvp() {
  const REEL_COUNT = 5;
  const STRIP_REPEAT_COUNT = 3;
  const DESIGN_CANVAS_WIDTH = 360;
  const BASE_SYMBOL_BOX = 64;
  const BASE_BOARD_ROWS = 4;
  const DOWNWARD_SIGN = 1;
  const DEFAULT_START_DELAYS = [0, 0, 0, 0, 0];
  const EXPORT_FPS = 30;
  const SIMULATION_STEP_MS = 1000 / 60;
  const MIN_SYMBOL_SCALE = 0.2;
  const TEMPLATE_SIZES = {
    "1080x1920": { width: 1080, height: 1920 },
    "1080x1350": { width: 1080, height: 1350 },
    "1080x1080": { width: 1080, height: 1080 },
  };
  const PATTERN_DEFINITIONS = {
    v: {
      getLandingRows(visibleRows) {
        if (visibleRows === 5) {
          return [2, 3, 4, 3, 2];
        }
        if (visibleRows === 3) {
          return [0, 1, 2, 1, 0];
        }

        const basePattern = [2, 3, 4, 3, 2];
        const maxRow = Math.max(visibleRows - 1, 0);
        return basePattern.map((row) => Math.round((row / 4) * maxRow));
      },
    },
    invertedV: {
      getLandingRows(visibleRows) {
        if (visibleRows === 5) {
          return [4, 3, 2, 3, 4];
        }
        if (visibleRows === 3) {
          return [2, 1, 0, 1, 2];
        }

        const basePattern = [4, 3, 2, 3, 4];
        const maxRow = Math.max(visibleRows - 1, 0);
        return basePattern.map((row) => Math.round((row / 4) * maxRow));
      },
    },
    horizontal: {
      getLandingRows(visibleRows) {
        const mid = Math.floor(visibleRows / 2);
        return [mid, mid, mid, mid, mid];
      },
    },
    w: {
      getLandingRows(visibleRows) {
        const maxRow = Math.max(visibleRows - 1, 0);
        const upper = Math.max(maxRow - 1, 0);
        return [upper, maxRow, upper, maxRow, upper];
      },
    },
    checker: {
      getLandingRows(visibleRows) {
        const mid = Math.floor(visibleRows / 2);
        return [mid, mid, mid, mid, mid];
      },
      getTargetGrid(visibleRows) {
        return Array.from({ length: 5 }, (_, reelIndex) => {
          const rows = [];
          for (let row = 0; row < visibleRows; row++) {
            if ((reelIndex + row) % 2 === 0) rows.push(row);
          }
          return rows;
        });
      },
    },
  };

  const reelsRoot = document.getElementById("reels");
  const boardWrap = document.getElementById("board-wrap");
  const boardStage = document.getElementById("board-stage");
  const boardComposition = document.getElementById("board-composition");
  const boardScene = document.getElementById("board-scene");
  const boardBaseLayer = document.getElementById("board-base-layer");
  const boardFrameMedia = document.getElementById("board-frame-media");
  const canvasTemplateLabel = document.getElementById("canvas-template-label");
  const framePreview = document.getElementById("frame-preview");
  const frameFileLabel = document.getElementById("frame-file-label");
  const frameRemoveBtn = document.getElementById("frame-remove");
  const patternSelect = document.getElementById("pattern-select");
  const exportVideoBtn = document.getElementById("export-video");
  const exportFeedback = document.getElementById("export-feedback");
  const symbolList = document.getElementById("symbol-list");
  const symbolCountLabel = document.getElementById("symbol-count-label");
  const symbolsClearBtn = document.getElementById("symbols-clear");
  const canvasTemplate = document.getElementById("canvas-template");
  const autoFitBoardBtn = document.getElementById("auto-fit-board");
  const resetAlignmentBtn = document.getElementById("reset-alignment");
  const reshuffleEndingBtn = document.getElementById("reshuffle-ending");
  const btnPlay = document.getElementById("btn-play");
  const btnPause = document.getElementById("btn-pause");
  const btnReset = document.getElementById("btn-reset");
  const timelineState = document.getElementById("timeline-state");
  const timelineDuration = document.getElementById("timeline-duration");
  const timelineProgressText = document.getElementById("timeline-progress-text");
  const timelineProgressFill = document.getElementById("timeline-progress");

  const controlEls = {
    frameImage: document.getElementById("frame-image"),
    symbolImages: document.getElementById("symbol-images"),
    patternSelect: document.getElementById("pattern-select"),
    exportVideo: document.getElementById("export-video"),
    canvasTemplate: document.getElementById("canvas-template"),
    reelGap: document.getElementById("reel-gap"),
    reelGapNum: document.getElementById("reel-gap-num"),
    symbolScale: document.getElementById("symbol-scale"),
    symbolScaleNum: document.getElementById("symbol-scale-num"),
    rowGap: document.getElementById("row-gap"),
    rowGapNum: document.getElementById("row-gap-num"),
    boardScale: document.getElementById("board-scale"),
    boardScaleNum: document.getElementById("board-scale-num"),
    boardOffsetX: document.getElementById("board-offset-x"),
    boardOffsetXNum: document.getElementById("board-offset-x-num"),
    boardOffsetY: document.getElementById("board-offset-y"),
    boardOffsetYNum: document.getElementById("board-offset-y-num"),
    reelGroupOffsetY: document.getElementById("reel-group-offset-y"),
    reelGroupOffsetYNum: document.getElementById("reel-group-offset-y-num"),
    debugGuides: document.getElementById("debug-guides"),
    visibleRows: document.getElementById("visible-rows"),
    visibleRowsNum: document.getElementById("visible-rows-num"),
    startEasing: document.getElementById("start-easing"),
    stopEasing: document.getElementById("stop-easing"),
    spinDuration: document.getElementById("spin-duration"),
    spinDurationNum: document.getElementById("spin-duration-num"),
    burstStartPoint: document.getElementById("burst-start-point"),
    burstStartPointNum: document.getElementById("burst-start-point-num"),
    burstMultiplier: document.getElementById("burst-multiplier"),
    burstMultiplierNum: document.getElementById("burst-multiplier-num"),
    bounceAmount: document.getElementById("bounce-amount"),
    bounceAmountNum: document.getElementById("bounce-amount-num"),
    stopDuration: document.getElementById("stop-duration"),
    stopDurationNum: document.getElementById("stop-duration-num"),
    settleDuration: document.getElementById("settle-duration"),
    settleDurationNum: document.getElementById("settle-duration-num"),
    startDelays: [1, 2, 3, 4, 5].map((n) => document.getElementById(`start-delay-${n}`)),
    stopDelays: [1, 2, 3, 4, 5].map((n) => document.getElementById(`stop-delay-${n}`)),
  };

  const requiredEls = [
    reelsRoot,
    boardWrap,
    boardStage,
    boardComposition,
    boardScene,
    boardBaseLayer,
    boardFrameMedia,
    canvasTemplateLabel,
    framePreview,
    frameFileLabel,
    frameRemoveBtn,
    patternSelect,
    exportVideoBtn,
    exportFeedback,
    symbolList,
    symbolCountLabel,
    symbolsClearBtn,
    canvasTemplate,
    autoFitBoardBtn,
    resetAlignmentBtn,
    reshuffleEndingBtn,
    btnPlay,
    btnPause,
    btnReset,
    timelineState,
    timelineDuration,
    timelineProgressText,
    timelineProgressFill,
    controlEls.frameImage,
    controlEls.symbolImages,
    controlEls.patternSelect,
    controlEls.exportVideo,
    controlEls.canvasTemplate,
    controlEls.reelGap,
    controlEls.reelGapNum,
    controlEls.symbolScale,
    controlEls.symbolScaleNum,
    controlEls.rowGap,
    controlEls.rowGapNum,
    controlEls.boardScale,
    controlEls.boardScaleNum,
    controlEls.boardOffsetX,
    controlEls.boardOffsetXNum,
    controlEls.boardOffsetY,
    controlEls.boardOffsetYNum,
    controlEls.reelGroupOffsetY,
    controlEls.reelGroupOffsetYNum,
    controlEls.debugGuides,
    controlEls.visibleRows,
    controlEls.visibleRowsNum,
    controlEls.startEasing,
    controlEls.stopEasing,
    controlEls.spinDuration,
    controlEls.spinDurationNum,
    controlEls.burstStartPoint,
    controlEls.burstStartPointNum,
    controlEls.burstMultiplier,
    controlEls.burstMultiplierNum,
    controlEls.bounceAmount,
    controlEls.bounceAmountNum,
    controlEls.stopDuration,
    controlEls.stopDurationNum,
    controlEls.settleDuration,
    controlEls.settleDurationNum,
    ...controlEls.startDelays,
    ...controlEls.stopDelays,
  ];

  if (requiredEls.some((el) => el == null)) return;

  const config = {
    layout: {
      reelGap: 10,
      symbolScale: 1.0,
      rowGap: 0,
      boardScale: 1.0,
      boardOffsetX: 0,
      boardOffsetY: 0,
      reelGroupOffsetY: 0,
      debugGuides: false,
      visibleRows: 4,
      canvasTemplate: "1080x1920",
    },
    motion: {
      pattern: "v",
      targetSymbolIndex: 0,
      startEasing: "easeInCubic",
      stopEasing: "easeOutCubic",
      spinDuration: 2600,
      burstStartPoint: 35,
      burstMultiplier: 2.0,
      bounceAmount: 12,
      stopDuration: 260,
      settleDuration: 360,
      startDelays: [...DEFAULT_START_DELAYS],
      stopDelays: [180, 300, 440, 580, 760],
    },
  };

  let runtime = {
    symbolBox: BASE_SYMBOL_BOX,
    symbolCount: 14,
    rowStep: BASE_SYMBOL_BOX,
    cycleHeight: BASE_SYMBOL_BOX * 14,
    speedPerMs: 2,
    totalTimelineDuration: 3500,
    boardBaseWidth: BASE_SYMBOL_BOX * REEL_COUNT + 10 * (REEL_COUNT - 1),
    boardBaseHeight: BASE_SYMBOL_BOX * BASE_BOARD_ROWS,
    bounceOffset: 12,
  };

  let resolvedLayout = {
    templateWidth: 1080,
    templateHeight: 1920,
    templateScale: 3,
    symbolBox: BASE_SYMBOL_BOX * 3,
    rowStep: BASE_SYMBOL_BOX * 3,
    reelGap: 30,
    reelGroupWidth: (BASE_SYMBOL_BOX * REEL_COUNT + 10 * (REEL_COUNT - 1)) * 3,
    reelGroupHeight: BASE_SYMBOL_BOX * BASE_BOARD_ROWS * 3,
    reelGroupX: 0,
    reelGroupY: 0,
    boardOffsetX: 0,
    boardOffsetY: 0,
    boardScale: 1,
    symbolScale: 1,
  };

  let reelStates = [];
  let animationMode = "idle";
  let elapsedMs = 0;
  let simulatedElapsedMs = 0;
  let frameId = null;
  let lastFrameTime = null;
  let exportInProgress = false;
  let lastKnownMainState = "Idle";
  const assetState = {
    frameAsset: null,
    symbolAssets: [],
  };
  const endingState = {
    fillerRowsByReel: [],
    signature: "",
  };
  let exportFeedbackTimer = null;
  const exportImageCache = new Map();

  function clampNumber(value, min, max) {
    const n = Number(value);
    if (Number.isNaN(n)) return min;
    return Math.min(Math.max(n, min), max);
  }

  function applyEasing(name, t) {
    const p = Math.min(Math.max(t, 0), 1);
    if (name === "easeInQuad") return p * p;
    if (name === "easeInCubic") return p * p * p;
    if (name === "easeOutQuad") return 1 - (1 - p) * (1 - p);
    if (name === "easeOutCubic") return 1 - Math.pow(1 - p, 3);
    if (name === "easeOutSine") return Math.sin((p * Math.PI) / 2);
    return p;
  }

  function getFallbackLabels() {
    return Array.from({ length: 12 }, (_, i) => `Symbol ${i + 1}`);
  }

  function getSymbolPool() {
    if (assetState.symbolAssets.length > 0) {
      return assetState.symbolAssets.map((asset, index) => ({
        index,
        label: asset.name,
        type: "asset",
        url: asset.url,
      }));
    }

    return getFallbackLabels().map((label, index) => ({
      index,
      label,
      type: "dummy",
      url: null,
    }));
  }

  function getClampedTargetSymbolIndex() {
    return clampNumber(config.motion.targetSymbolIndex, 0, Math.max(getSymbolPool().length - 1, 0));
  }

  function normalizeTargetSymbolIndex() {
    config.motion.targetSymbolIndex = getClampedTargetSymbolIndex();
  }

  function getActivePatternDefinition() {
    return PATTERN_DEFINITIONS[config.motion.pattern] || PATTERN_DEFINITIONS.v;
  }

  function getLandingRowIndex(reelIndex) {
    const landingRows = getActivePatternDefinition().getLandingRows(config.layout.visibleRows);
    return landingRows[reelIndex] ?? landingRows[Math.floor(REEL_COUNT / 2)] ?? 0;
  }

  function getLandingLeadRows() {
    return config.layout.visibleRows === 5
      ? 2
      : Math.min(runtime.symbolCount - 1, Math.max(1, Math.floor(config.layout.visibleRows / 2)));
  }

  function getAlignedStopOffset(offset) {
    const normalized = offset / runtime.rowStep;
    if (DOWNWARD_SIGN >= 0) {
      return Math.ceil(normalized - 1e-6) * runtime.rowStep;
    }
    return Math.floor(normalized + 1e-6) * runtime.rowStep;
  }

  function projectOffsetAtStopStart(reelState, reelTime) {
    if (reelTime >= reelState.stopStartTime) {
      return reelState.offset;
    }

    const spinDuration = Math.max(1, reelState.stopStartTime - reelState.startDelay);
    const remainingDuration = reelState.stopStartTime - reelTime;
    const steps = Math.max(1, Math.ceil(remainingDuration / 16));
    const sliceDuration = remainingDuration / steps;
    let projectedOffset = reelState.offset;

    for (let step = 0; step < steps; step += 1) {
      const sampleTime = reelTime + sliceDuration * (step + 0.5);
      const spinElapsed = sampleTime - reelState.startDelay;
      const spinProgress = Math.min(Math.max(spinElapsed / spinDuration, 0), 1);
      const speedMultiplier = getSpinSpeedMultiplier(spinProgress);
      projectedOffset += runtime.speedPerMs * speedMultiplier * sliceDuration * DOWNWARD_SIGN;
    }

    return projectedOffset;
  }

  function unwrapTargetStartIndex(currentStartIndex, targetStartIndex) {
    let unwrapped = targetStartIndex;
    while (unwrapped < currentStartIndex) {
      unwrapped += runtime.symbolCount;
    }
    return unwrapped;
  }

  function pickAvailableSymbolIndex(poolSize, options = {}) {
    if (poolSize <= 0) return 0;

    const excludedIndex = poolSize > 1 ? options.excludedIndex ?? -1 : -1;
    const preferredIndex =
      Number.isInteger(options.preferredIndex) && options.preferredIndex >= 0
        ? clampNumber(options.preferredIndex, 0, poolSize - 1)
        : null;
    const avoidIndices = new Set(Array.isArray(options.avoidIndices) ? options.avoidIndices : []);
    const allCandidates = [];

    for (let i = 0; i < poolSize; i += 1) {
      if (i === excludedIndex) continue;
      allCandidates.push(i);
    }

    const baseCandidates =
      allCandidates.length > 0 ? allCandidates : Array.from({ length: poolSize }, (_, index) => index);
    if (preferredIndex != null && baseCandidates.includes(preferredIndex) && !avoidIndices.has(preferredIndex)) {
      return preferredIndex;
    }

    const filteredCandidates = baseCandidates.filter((index) => !avoidIndices.has(index));
    const choicePool = filteredCandidates.length > 0 ? filteredCandidates : baseCandidates;
    return choicePool[Math.floor(Math.random() * choicePool.length)];
  }

  function getTransitionLeadSymbolIndex(reelState, sequenceIndex, previousSymbolIndex) {
    const poolSize = getSymbolPool().length;
    const targetIndex = getClampedTargetSymbolIndex();
    const currentSymbolIndex = reelState.sequence[sequenceIndex];
    return pickAvailableSymbolIndex(poolSize, {
      excludedIndex: targetIndex,
      preferredIndex: currentSymbolIndex,
      avoidIndices: previousSymbolIndex >= 0 ? [previousSymbolIndex] : [],
    });
  }

  function renderSymbolMedia(mediaEl, symbolIndex) {
    const pool = getSymbolPool();
    const safeIndex = clampNumber(symbolIndex, 0, Math.max(pool.length - 1, 0));
    const symbol = pool[safeIndex];

    mediaEl.innerHTML = "";
    mediaEl.style.transform = `scale(${Math.max(resolvedLayout.symbolScale, MIN_SYMBOL_SCALE)})`;
    if (!symbol) return;

    if (symbol.type === "asset") {
      const img = document.createElement("img");
      img.src = symbol.url;
      img.alt = symbol.label;
      mediaEl.appendChild(img);
      return;
    }

    mediaEl.textContent = symbol.label;
  }

  function renderStripSequence(reelState) {
    reelState.mediaEls.forEach((mediaEl, index) => {
      renderSymbolMedia(mediaEl, reelState.sequence[index]);
    });
  }

  function resetReelSequence(reelState) {
    reelState.sequence = [...reelState.baseSequence];
    reelState.landingPreloaded = false;
    renderStripSequence(reelState);
    reelState.stackApplied = false;
  }

  function getVisibleSequenceStartIndex(offset) {
    const wrappedOffset = ((offset % runtime.cycleHeight) + runtime.cycleHeight) % runtime.cycleHeight;
    const stepIndex = Math.round(wrappedOffset / runtime.rowStep) % runtime.symbolCount;
    return runtime.symbolCount - stepIndex;
  }

  function wrapSequenceIndex(index) {
    const total = runtime.symbolCount * STRIP_REPEAT_COUNT;
    return ((index % total) + total) % total;
  }

  function getEndingStateSignature() {
    return JSON.stringify({
      pattern: config.motion.pattern,
      poolSize: getSymbolPool().length,
      targetSymbolIndex: getClampedTargetSymbolIndex(),
      visibleRows: config.layout.visibleRows,
    });
  }

  function buildEndingLayout() {
    const poolSize = getSymbolPool().length;
    if (poolSize <= 0) {
      endingState.fillerRowsByReel = [];
      endingState.signature = getEndingStateSignature();
      return;
    }

    const patternDef = getActivePatternDefinition();
    const targetGrid = patternDef.getTargetGrid
      ? patternDef.getTargetGrid(config.layout.visibleRows)
      : null;

    endingState.fillerRowsByReel = Array.from({ length: REEL_COUNT }, (_, reelIndex) => {
      const targetIndex = getClampedTargetSymbolIndex();

      if (targetGrid) {
        const targetRowSet = new Set(targetGrid[reelIndex] || []);
        const fillerRows = [];
        for (let row = 0; row < config.layout.visibleRows; row++) {
          if (targetRowSet.has(row)) {
            fillerRows.push(targetIndex);
          } else {
            fillerRows.push(
              pickAvailableSymbolIndex(poolSize, {
                excludedIndex: targetIndex,
                avoidIndices: row > 0 ? [fillerRows[row - 1]] : [],
              })
            );
          }
        }
        return fillerRows;
      }

      const landingRow = getLandingRowIndex(reelIndex);
      const currentRows = endingState.fillerRowsByReel[reelIndex];
      const fillerRows =
        currentRows && currentRows.length === config.layout.visibleRows
          ? [...currentRows]
          : buildNoImmediateRepeatSequence(config.layout.visibleRows, poolSize, {
              excludedIndex: targetIndex,
            });
      for (let row = 0; row < fillerRows.length; row += 1) {
        if (row === landingRow) continue;
        if (poolSize <= 1) {
          fillerRows[row] = targetIndex;
          continue;
        }
        if (fillerRows[row] === targetIndex) {
          fillerRows[row] = pickAvailableSymbolIndex(poolSize, {
            excludedIndex: targetIndex,
            avoidIndices: row > 0 ? [fillerRows[row - 1]] : [],
          });
        }
      }
      fillerRows[landingRow] = targetIndex;
      return fillerRows;
    });
    endingState.signature = getEndingStateSignature();
  }

  function ensureEndingLayout() {
    if (
      endingState.fillerRowsByReel.length !== REEL_COUNT ||
      endingState.signature !== getEndingStateSignature()
    ) {
      buildEndingLayout();
    }
  }

  function prepareLandingPatternForReel(reelState, reelIndex, phase = "stop") {
    if (phase === "stop" && reelState.stackApplied) return;

    ensureEndingLayout();
    if (!endingState.fillerRowsByReel[reelIndex]) return;

    const currentVisibleStartIndex = getVisibleSequenceStartIndex(reelState.offset);
    const rawTargetStartIndex = getVisibleSequenceStartIndex(reelState.targetOffset);
    const visibleStartIndex = unwrapTargetStartIndex(currentVisibleStartIndex, rawTargetStartIndex);
    const visibleSequence = endingState.fillerRowsByReel[reelIndex];
    const landingLeadRows = getLandingLeadRows();
    const firstUpcomingRowIndex = currentVisibleStartIndex + config.layout.visibleRows;

    for (let repeat = 0; repeat < STRIP_REPEAT_COUNT; repeat += 1) {
      const repeatBase = repeat * runtime.symbolCount;
      let previousAssignedSymbol = -1;
      for (let row = -landingLeadRows; row < config.layout.visibleRows; row += 1) {
        const logicalRowIndex = visibleStartIndex + row;
        if (phase === "spin" && logicalRowIndex < firstUpcomingRowIndex) {
          previousAssignedSymbol = reelState.sequence[wrapSequenceIndex(repeatBase + logicalRowIndex)];
          continue;
        }

        const sequenceIndex = wrapSequenceIndex(repeatBase + logicalRowIndex);
        const symbolIndex =
          row < 0
            ? getTransitionLeadSymbolIndex(reelState, sequenceIndex, previousAssignedSymbol)
            : visibleSequence[row];
        reelState.sequence[sequenceIndex] = symbolIndex;
        previousAssignedSymbol = symbolIndex;
      }
    }

    if (phase === "stop") {
      reelState.stackApplied = true;
    }
    renderStripSequence(reelState);
  }

  function getSpinSpeedMultiplier(spinProgress) {
    const burstStart = clampNumber(config.motion.burstStartPoint / 100, 0.05, 0.9);
    const burstEnd = Math.min(0.92, burstStart + 0.35);
    const burstSpeed = Math.max(0.2, config.motion.burstMultiplier);
    const startBase = 0.35;
    const endBase = 0.25;

    if (spinProgress < burstStart) {
      const p = burstStart === 0 ? 1 : spinProgress / burstStart;
      const eased = applyEasing(config.motion.startEasing, p);
      return startBase + (1 - startBase) * eased;
    }

    if (spinProgress < burstEnd) {
      const p = (spinProgress - burstStart) / Math.max(0.001, burstEnd - burstStart);
      return 1 + (burstSpeed - 1) * p;
    }

    const p = (spinProgress - burstEnd) / Math.max(0.001, 1 - burstEnd);
    const eased = applyEasing(config.motion.stopEasing, p);
    return burstSpeed + (endBase - burstSpeed) * eased;
  }

  function revokeUrl(url) {
    exportImageCache.delete(url);
    if (url) URL.revokeObjectURL(url);
  }

  function setFrameAsset(file) {
    if (assetState.frameAsset) {
      revokeUrl(assetState.frameAsset.url);
      assetState.frameAsset = null;
    }
    if (file) {
      assetState.frameAsset = {
        url: URL.createObjectURL(file),
        name: file.name,
      };
    }
  }

  function addSymbolAssets(files) {
    files.forEach((file) => {
      assetState.symbolAssets.push({
        url: URL.createObjectURL(file),
        name: file.name,
      });
    });
  }

  function removeSymbolAsset(index) {
    const target = assetState.symbolAssets[index];
    if (!target) return;
    revokeUrl(target.url);
    assetState.symbolAssets.splice(index, 1);
  }

  function clearSymbolAssets() {
    assetState.symbolAssets.forEach((asset) => revokeUrl(asset.url));
    assetState.symbolAssets = [];
  }

  function renderAssetPanel() {
    framePreview.innerHTML = "";
    if (assetState.frameAsset) {
      const img = document.createElement("img");
      img.src = assetState.frameAsset.url;
      img.alt = "Frame Preview";
      framePreview.appendChild(img);
      frameFileLabel.textContent = assetState.frameAsset.name;
      framePreview.setAttribute("aria-label", "Change frame image");
      frameRemoveBtn.disabled = false;
    } else {
      framePreview.textContent = "No frame image";
      frameFileLabel.textContent = "No frame image";
      framePreview.setAttribute("aria-label", "Choose frame image");
      frameRemoveBtn.disabled = true;
    }

    symbolList.innerHTML = "";
    const symbolPool = getSymbolPool();
    normalizeTargetSymbolIndex();
    symbolCountLabel.textContent =
      assetState.symbolAssets.length > 0
        ? `${assetState.symbolAssets.length} symbols uploaded`
        : `Using ${symbolPool.length} symbols`;
    symbolsClearBtn.disabled = assetState.symbolAssets.length === 0;

    symbolPool.forEach((symbol, i) => {
      const item = document.createElement("div");
      item.className = "asset-symbol-item";
      if (i === config.motion.targetSymbolIndex) {
        item.classList.add("asset-symbol-item--selected");
      }
      item.dataset.symbolIndex = `${i}`;

      const thumb = document.createElement("div");
      thumb.className = "asset-symbol-thumb";
      if (symbol.type === "asset") {
        const img = document.createElement("img");
        img.src = symbol.url;
        img.alt = `Symbol ${i + 1}`;
        thumb.appendChild(img);
      } else {
        thumb.textContent = `${i + 1}`;
      }

      const name = document.createElement("div");
      name.className = "asset-symbol-name";
      name.textContent = symbol.type === "asset" ? `${i + 1}. ${symbol.label}` : symbol.label;
      name.title = name.textContent;

      item.appendChild(thumb);
      item.appendChild(name);

      if (symbol.type === "asset") {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "btn btn--small asset-symbol-remove";
        remove.textContent = "Remove";
        remove.dataset.index = `${i}`;

        const meta = document.createElement("div");
        meta.className = "asset-symbol-meta";
        meta.appendChild(remove);
        item.appendChild(meta);
      }
      symbolList.appendChild(item);
    });
  }

  function buildNoImmediateRepeatSequence(length, poolSize, options = {}) {
    if (poolSize <= 0) return [];

    const out = [];
    let prev = -1;
    for (let i = 0; i < length; i += 1) {
      const next = pickAvailableSymbolIndex(poolSize, {
        excludedIndex: options.excludedIndex,
        avoidIndices: prev >= 0 ? [prev] : [],
      });
      out.push(next);
      prev = next;
    }
    return out;
  }

  function renderBoardFrame() {
    boardFrameMedia.innerHTML = "";
    if (assetState.frameAsset) {
      const frameImg = document.createElement("img");
      frameImg.src = assetState.frameAsset.url;
      frameImg.alt = "Board Frame";
      boardFrameMedia.appendChild(frameImg);
    }
  }

  function applyPreviewStageFit() {
    const fit = getPreviewFitMetrics();
    boardStage.style.width = `${resolvedLayout.templateWidth}px`;
    boardStage.style.height = `${resolvedLayout.templateHeight}px`;
    boardStage.style.transform = `translate(-50%, -50%) scale(${fit.scale})`;
  }

  function getCanvasTemplateSize() {
    return TEMPLATE_SIZES[config.layout.canvasTemplate] || TEMPLATE_SIZES["1080x1920"];
  }

  function buildResolvedLayout() {
    const templateSize = getCanvasTemplateSize();
    const templateScale = templateSize.width / DESIGN_CANVAS_WIDTH;
    const designSymbolBox = BASE_SYMBOL_BOX;
    const designRowStep = Math.max(24, BASE_SYMBOL_BOX + config.layout.rowGap);
    const designReelGap = config.layout.reelGap;
    const designReelGroupWidth = Math.max(
      designSymbolBox * REEL_COUNT + designReelGap * (REEL_COUNT - 1),
      designSymbolBox * 2
    );
    const designReelGroupHeight = config.layout.visibleRows * designRowStep;
    const symbolBox = Math.round(designSymbolBox * templateScale);
    const rowStep = Math.round(designRowStep * templateScale);
    const reelGap = Math.round(designReelGap * templateScale);
    const reelGroupWidth = Math.round(designReelGroupWidth * templateScale);
    const reelGroupHeight = Math.round(designReelGroupHeight * templateScale);
    const defaultGroupHeight = Math.round(BASE_BOARD_ROWS * BASE_SYMBOL_BOX * templateScale);
    const reelGroupCenterY =
      templateSize.height - defaultGroupHeight / 2 + config.layout.reelGroupOffsetY * templateScale;

    return {
      templateWidth: templateSize.width,
      templateHeight: templateSize.height,
      templateScale,
      symbolBox,
      rowStep,
      reelGap,
      reelGroupWidth,
      reelGroupHeight,
      reelGroupX: Math.round((templateSize.width - reelGroupWidth) / 2),
      reelGroupY: Math.round(reelGroupCenterY - reelGroupHeight / 2),
      boardOffsetX: Math.round(config.layout.boardOffsetX * templateScale),
      boardOffsetY: Math.round(config.layout.boardOffsetY * templateScale),
      boardScale: config.layout.boardScale,
      symbolScale: clampNumber(config.layout.symbolScale, MIN_SYMBOL_SCALE, 4.0),
      bounceOffset: Math.round(config.motion.bounceAmount * templateScale),
    };
  }

  function getPreviewFitMetrics(layout = resolvedLayout) {
    const availableWidth = Math.max(260, (boardWrap.clientWidth || 420) - 2);
    const availableHeight = Math.max(320, (boardWrap.clientHeight || 720) - 2);
    const scale = Math.max(
      0.01,
      Math.min(availableWidth / layout.templateWidth, availableHeight / layout.templateHeight)
    );

    return {
      scale,
      width: layout.templateWidth * scale,
      height: layout.templateHeight * scale,
    };
  }

  function updatePatternUi() {
    controlEls.patternSelect.value = config.motion.pattern;
    const cards = document.querySelectorAll(".pattern-card");
    cards.forEach((card) => {
      card.classList.toggle("pattern-card--active", card.dataset.pattern === config.motion.pattern);
    });
  }

  function getCanvasTemplateLabel(templateValue) {
    const template = TEMPLATE_SIZES[templateValue] || TEMPLATE_SIZES["1080x1920"];
    return `${template.width} x ${template.height}`;
  }

  function updateCanvasTemplateUi() {
    controlEls.canvasTemplate.value = config.layout.canvasTemplate;
    canvasTemplateLabel.textContent = getCanvasTemplateLabel(config.layout.canvasTemplate);
  }

  function formatDuration(ms) {
    return `${(Math.max(ms, 0) / 1000).toFixed(1)}s`;
  }

  function showExportFeedback(message, isError = false) {
    if (exportFeedbackTimer != null) {
      window.clearTimeout(exportFeedbackTimer);
    }

    exportFeedback.textContent = message;
    exportFeedback.classList.add("export-feedback--visible");
    exportFeedback.style.color = isError ? "#b54708" : "";

    exportFeedbackTimer = window.setTimeout(() => {
      exportFeedback.classList.remove("export-feedback--visible");
      exportFeedback.style.color = "";
    }, 2200);
  }

  function loadRenderableImage(url) {
    if (!url) return Promise.resolve(null);
    const cached = exportImageCache.get(url);
    if (cached?.image) {
      return Promise.resolve(cached.image);
    }
    if (cached?.promise) {
      return cached.promise;
    }

    const cacheEntry = {
      image: null,
      promise: null,
    };
    cacheEntry.promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        cacheEntry.image = img;
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
    exportImageCache.set(url, cacheEntry);
    return cacheEntry.promise;
  }

  function getCachedRenderableImage(url) {
    return exportImageCache.get(url)?.image || null;
  }

  async function preloadRenderableAssets() {
    const assetUrls = [];
    if (assetState.frameAsset?.url) {
      assetUrls.push(assetState.frameAsset.url);
    }
    assetState.symbolAssets.forEach((asset) => {
      if (asset.url) {
        assetUrls.push(asset.url);
      }
    });
    await Promise.all(assetUrls.map((url) => loadRenderableImage(url)));
  }

  function applyBoardLayerTransformToContext(ctx, layout = resolvedLayout) {
    ctx.translate(layout.boardOffsetX, layout.boardOffsetY);
    ctx.translate(layout.templateWidth / 2, layout.templateHeight / 2);
    ctx.scale(layout.boardScale, layout.boardScale);
    ctx.translate(-layout.templateWidth / 2, -layout.templateHeight / 2);
  }

  function traceRoundedRect(ctx, x, y, width, height, radius) {
    const safeRadius = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + safeRadius, y);
    ctx.lineTo(x + width - safeRadius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
    ctx.lineTo(x + width, y + height - safeRadius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
    ctx.lineTo(x + safeRadius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
    ctx.lineTo(x, y + safeRadius);
    ctx.quadraticCurveTo(x, y, x + safeRadius, y);
    ctx.closePath();
  }

  function drawBoardLayerChrome(ctx, width, height) {
    const borderInset = 1;
    const borderRadius = 18;
    const shadeHeight = Math.max(28, Math.round(height * 0.045));

    ctx.save();
    traceRoundedRect(ctx, borderInset, borderInset, width - borderInset * 2, height - borderInset * 2, borderRadius);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(59, 97, 131, 0.42)";
    ctx.stroke();
    ctx.clip();

    const topShade = ctx.createLinearGradient(0, 0, 0, shadeHeight);
    topShade.addColorStop(0, "rgba(27, 43, 59, 0.35)");
    topShade.addColorStop(1, "rgba(27, 43, 59, 0)");
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, width, shadeHeight);

    const bottomShade = ctx.createLinearGradient(0, height - shadeHeight, 0, height);
    bottomShade.addColorStop(0, "rgba(27, 43, 59, 0)");
    bottomShade.addColorStop(1, "rgba(27, 43, 59, 0.35)");
    ctx.fillStyle = bottomShade;
    ctx.fillRect(0, height - shadeHeight, width, shadeHeight);
    ctx.restore();
  }

  function drawSymbolToContext(ctx, symbolIndex, x, y, cellSize, layout = resolvedLayout) {
    const pool = getSymbolPool();
    const safeIndex = clampNumber(symbolIndex, 0, Math.max(pool.length - 1, 0));
    const symbol = pool[safeIndex];
    if (!symbol) return;

    const scaledSize = cellSize * Math.max(layout.symbolScale, MIN_SYMBOL_SCALE);
    const drawX = x + (cellSize - scaledSize) / 2;
    const drawY = y + (cellSize - scaledSize) / 2;

    if (symbol.type === "asset" && symbol.url) {
      const image = getCachedRenderableImage(symbol.url);
      if (image) {
        ctx.drawImage(image, drawX, drawY, scaledSize, scaledSize);
      }
      return;
    }

    ctx.fillStyle = "#4a5d70";
    ctx.font = `${Math.max(12, Math.round(cellSize * 0.18))}px Segoe UI`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol.label, x + cellSize / 2, y + cellSize / 2);
  }

  function drawTemplateBackdrop(ctx, layout = resolvedLayout) {
    const stageGradient = ctx.createLinearGradient(0, 0, 0, layout.templateHeight);
    stageGradient.addColorStop(0, "#ffffff");
    stageGradient.addColorStop(1, "#eef4fb");
    ctx.fillStyle = stageGradient;
    ctx.fillRect(0, 0, layout.templateWidth, layout.templateHeight);
  }

  function drawBoardLayerToContext(ctx, layout = resolvedLayout) {
    ctx.save();
    applyBoardLayerTransformToContext(ctx, layout);

    const frameImage = assetState.frameAsset?.url ? getCachedRenderableImage(assetState.frameAsset.url) : null;
    if (frameImage) {
      ctx.drawImage(frameImage, 0, 0, layout.templateWidth, layout.templateHeight);
    } else {
      const boardGradient = ctx.createLinearGradient(0, 0, 0, layout.templateHeight);
      boardGradient.addColorStop(0, "#f6f9fd");
      boardGradient.addColorStop(1, "#e8f0f8");
      ctx.fillStyle = boardGradient;
      ctx.fillRect(0, 0, layout.templateWidth, layout.templateHeight);
      drawBoardLayerChrome(ctx, layout.templateWidth, layout.templateHeight);
    }
    ctx.restore();
  }

  function drawReelsLayerToContext(ctx, states = reelStates, layout = resolvedLayout) {
    const symbolBox = layout.symbolBox;
    const rowStep = layout.rowStep;
    const groupHeight = layout.reelGroupHeight;
    const groupStartX = layout.reelGroupX;
    const groupStartY = layout.reelGroupY;

    for (let reelIndex = 0; reelIndex < states.length; reelIndex += 1) {
      const reelState = states[reelIndex];
      const reelX = groupStartX + reelIndex * (symbolBox + layout.reelGap);
      const reelY = groupStartY;

      ctx.save();
      ctx.beginPath();
      ctx.rect(reelX, reelY, symbolBox, groupHeight);
      ctx.clip();

      const wrappedOffset =
        ((reelState.offset % runtime.cycleHeight) + runtime.cycleHeight) % runtime.cycleHeight;
      const translateY = -runtime.cycleHeight + wrappedOffset;
      for (let index = 0; index < reelState.sequence.length; index += 1) {
        const symbolY = reelY + translateY + index * rowStep;
        if (symbolY + rowStep < reelY || symbolY > reelY + groupHeight) {
          continue;
        }
        drawSymbolToContext(ctx, reelState.sequence[index], reelX, symbolY, symbolBox, layout);
      }

      ctx.restore();
    }
  }

  function renderBoardStageToCanvas(canvas, states = reelStates, layout = resolvedLayout) {
    const { templateWidth: width, templateHeight: height } = layout;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);

    drawTemplateBackdrop(ctx, layout);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    drawBoardLayerToContext(ctx, layout);
    drawReelsLayerToContext(ctx, states, layout);
    ctx.restore();
  }

  function getSupportedWebmMimeType() {
    const candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    return candidates.find((type) => window.MediaRecorder && MediaRecorder.isTypeSupported(type)) || "";
  }

  function createReelRuntimeState(baseSequence, index, stripEl = null, mediaEls = []) {
    const startOffset = getStartOffset(index);
    return {
      stripEl,
      mediaEls,
      baseSequence: [...baseSequence],
      sequence: [...baseSequence],
      offset: startOffset,
      targetOffset: 0,
      overshootOffset: 0,
      stopStartOffset: startOffset,
      stopStarted: false,
      landingPreloaded: false,
      stackApplied: false,
      startDelay: config.motion.startDelays[index],
      stopStartTime:
        config.motion.startDelays[index] +
        config.motion.spinDuration +
        config.motion.stopDelays[index],
    };
  }

  function resetReelRuntimeState(reelState, index) {
    reelState.offset = getStartOffset(index);
    reelState.targetOffset = 0;
    reelState.overshootOffset = 0;
    reelState.stopStartOffset = reelState.offset;
    reelState.stopStarted = false;
    reelState.landingPreloaded = false;
    reelState.stackApplied = false;
    reelState.startDelay = config.motion.startDelays[index];
    reelState.stopStartTime =
      config.motion.startDelays[index] +
      config.motion.spinDuration +
      config.motion.stopDelays[index];
    resetReelSequence(reelState);
    if (reelState.stripEl) {
      renderStripPosition(reelState.stripEl, reelState.offset);
    }
  }

  function canReuseBaseSequence(baseSequence, poolSize, totalCells) {
    return (
      Array.isArray(baseSequence) &&
      baseSequence.length === totalCells &&
      baseSequence.every((symbolIndex) => Number.isInteger(symbolIndex) && symbolIndex >= 0 && symbolIndex < poolSize)
    );
  }

  function buildExportReelStates() {
    return reelStates.map((reelState, index) => createReelRuntimeState(reelState.baseSequence, index, null, []));
  }

  async function exportCurrentPreviewWebm() {
    if (exportInProgress) return;

    const mediaRecorderSupported = typeof window.MediaRecorder !== "undefined";
    if (!mediaRecorderSupported) {
      showExportFeedback("This browser does not support MediaRecorder", true);
      return;
    }

    exportInProgress = true;
    exportVideoBtn.disabled = true;
    showExportFeedback("Preparing export...");

    let stream = null;
    try {
      ensureEndingLayout();
      await preloadRenderableAssets();
      const canvas = document.createElement("canvas");
      const exportStates = buildExportReelStates();
      const exportLayout = { ...resolvedLayout };
      const exportFrameDelta = 1000 / EXPORT_FPS;
      const totalExportDuration = runtime.totalTimelineDuration;
      const frameCount = Math.max(1, Math.ceil(totalExportDuration / exportFrameDelta) + 1);
      renderBoardStageToCanvas(canvas, exportStates, exportLayout);
      stream = canvas.captureStream(EXPORT_FPS);
      const captureTrack = stream.getVideoTracks()[0];
      const mimeType = getSupportedWebmMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      const stopped = new Promise((resolve, reject) => {
        recorder.onstop = resolve;
        recorder.onerror = () => reject(new Error("WebM recorder failed"));
      });

      recorder.start();
      let exportElapsed = 0;
      const exportStartWallTime = performance.now();
      for (let frame = 0; frame < frameCount; frame += 1) {
        const targetElapsed = Math.min(totalExportDuration, frame * exportFrameDelta);
        advanceReelStatesToElapsed(exportStates, exportElapsed, targetElapsed);
        exportElapsed = targetElapsed;
        renderBoardStageToCanvas(canvas, exportStates, exportLayout);
        captureTrack?.requestFrame?.();

        const nextFrameWallTime = exportStartWallTime + (frame + 1) * exportFrameDelta;
        const waitMs = nextFrameWallTime - performance.now();
        if (waitMs > 0) {
          await new Promise((resolve) => window.setTimeout(resolve, waitMs));
        }
      }
      renderBoardStageToCanvas(canvas, exportStates, exportLayout);
      captureTrack?.requestFrame?.();
      await new Promise((resolve) => window.setTimeout(resolve, exportFrameDelta));
      recorder.stop();
      await stopped;

      if (chunks.length === 0) {
        throw new Error("Recorder returned no video data");
      }

      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const filename = `slot-motion-preview-${config.layout.canvasTemplate}.webm`;
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showExportFeedback(`Downloading ${filename}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown error";
      showExportFeedback(`WebM export failed: ${message}`, true);
    } finally {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      exportInProgress = false;
      exportVideoBtn.disabled = false;
    }
  }

  function applyBoardAlignment() {
    applyPreviewStageFit();
    boardComposition.style.transform = "none";
    boardBaseLayer.style.transform = "none";
    boardScene.style.transform = "none";
    boardFrameMedia.style.transform = `translate(${resolvedLayout.boardOffsetX}px, ${resolvedLayout.boardOffsetY}px) scale(${resolvedLayout.boardScale})`;
    reelsRoot.style.left = `${resolvedLayout.reelGroupX}px`;
    reelsRoot.style.top = `${resolvedLayout.reelGroupY}px`;
    reelsRoot.style.transform = "none";
    boardStage.classList.toggle("board-stage--debug", config.layout.debugGuides);
  }

  function getStartOffset(index) {
    return index * Math.round(runtime.rowStep * 0.65);
  }

  function readControls() {
    config.layout.reelGap = clampNumber(controlEls.reelGap.value, -60, 420);
    config.layout.symbolScale = clampNumber(controlEls.symbolScale.value, MIN_SYMBOL_SCALE, 4.0);
    config.layout.rowGap = clampNumber(controlEls.rowGap.value, -160, 240);
    config.layout.canvasTemplate = controlEls.canvasTemplate.value;
    config.layout.boardScale = clampNumber(controlEls.boardScale.value, 0.1, 8.0);
    config.layout.boardOffsetX = clampNumber(controlEls.boardOffsetX.value, -500, 500);
    config.layout.boardOffsetY = clampNumber(controlEls.boardOffsetY.value, -500, 500);
    config.layout.reelGroupOffsetY = clampNumber(controlEls.reelGroupOffsetY.value, -2600, 2600);
    config.layout.debugGuides = controlEls.debugGuides.checked;
    config.layout.visibleRows = Math.round(clampNumber(controlEls.visibleRows.value, 1, 20));

    config.motion.startEasing = controlEls.startEasing.value;
    config.motion.stopEasing = controlEls.stopEasing.value;
    config.motion.spinDuration = clampNumber(controlEls.spinDuration.value, 100, 20000);
    config.motion.burstStartPoint = clampNumber(controlEls.burstStartPoint.value, 0, 100);
    config.motion.burstMultiplier = clampNumber(controlEls.burstMultiplier.value, 0.2, 10);
    config.motion.bounceAmount = clampNumber(controlEls.bounceAmount.value, 0, 200);
    config.motion.stopDuration = clampNumber(controlEls.stopDuration.value, 0, 5000);
    config.motion.settleDuration = clampNumber(controlEls.settleDuration.value, 0, 5000);

    for (let i = 0; i < REEL_COUNT; i += 1) {
      config.motion.startDelays[i] = clampNumber(controlEls.startDelays[i].value, 0, 2000);
      config.motion.stopDelays[i] = clampNumber(controlEls.stopDelays[i].value, 0, 2000);
    }
  }

  function syncControlInputs() {
    controlEls.reelGap.value = `${Math.round(config.layout.reelGap)}`;
    controlEls.reelGapNum.value = `${Math.round(config.layout.reelGap)}`;

    const symbolScaleValue = clampNumber(config.layout.symbolScale, MIN_SYMBOL_SCALE, 4.0);
    controlEls.symbolScale.value = symbolScaleValue.toFixed(2);
    controlEls.symbolScaleNum.value = symbolScaleValue.toFixed(2);
    controlEls.rowGap.value = `${Math.round(config.layout.rowGap)}`;
    controlEls.rowGapNum.value = `${Math.round(config.layout.rowGap)}`;
    updateCanvasTemplateUi();
    updatePatternUi();

    controlEls.boardScale.value = config.layout.boardScale.toFixed(2);
    controlEls.boardScaleNum.value = config.layout.boardScale.toFixed(2);
    controlEls.boardOffsetX.value = `${Math.round(config.layout.boardOffsetX)}`;
    controlEls.boardOffsetXNum.value = `${Math.round(config.layout.boardOffsetX)}`;
    controlEls.boardOffsetY.value = `${Math.round(config.layout.boardOffsetY)}`;
    controlEls.boardOffsetYNum.value = `${Math.round(config.layout.boardOffsetY)}`;
    controlEls.reelGroupOffsetY.value = `${Math.round(config.layout.reelGroupOffsetY)}`;
    controlEls.reelGroupOffsetYNum.value = `${Math.round(config.layout.reelGroupOffsetY)}`;
    controlEls.debugGuides.checked = config.layout.debugGuides;

    controlEls.visibleRows.value = `${config.layout.visibleRows}`;
    controlEls.visibleRowsNum.value = `${config.layout.visibleRows}`;

    controlEls.startEasing.value = config.motion.startEasing;
    controlEls.stopEasing.value = config.motion.stopEasing;

    controlEls.spinDuration.value = `${Math.round(config.motion.spinDuration)}`;
    controlEls.spinDurationNum.value = `${Math.round(config.motion.spinDuration)}`;
    controlEls.burstStartPoint.value = `${Math.round(config.motion.burstStartPoint)}`;
    controlEls.burstStartPointNum.value = `${Math.round(config.motion.burstStartPoint)}`;
    controlEls.burstMultiplier.value = config.motion.burstMultiplier.toFixed(2);
    controlEls.burstMultiplierNum.value = config.motion.burstMultiplier.toFixed(2);

    controlEls.bounceAmount.value = `${Math.round(config.motion.bounceAmount)}`;
    controlEls.bounceAmountNum.value = `${Math.round(config.motion.bounceAmount)}`;

    controlEls.stopDuration.value = `${Math.round(config.motion.stopDuration)}`;
    controlEls.stopDurationNum.value = `${Math.round(config.motion.stopDuration)}`;

    controlEls.settleDuration.value = `${Math.round(config.motion.settleDuration)}`;
    controlEls.settleDurationNum.value = `${Math.round(config.motion.settleDuration)}`;

    for (let i = 0; i < REEL_COUNT; i += 1) {
      controlEls.startDelays[i].value = `${Math.round(config.motion.startDelays[i])}`;
      controlEls.stopDelays[i].value = `${Math.round(config.motion.stopDelays[i])}`;
    }
  }

  function recalculateRuntime() {
    resolvedLayout = buildResolvedLayout();
    runtime.symbolBox = resolvedLayout.symbolBox;
    runtime.rowStep = resolvedLayout.rowStep;
    runtime.symbolCount = Math.max(config.layout.visibleRows + 8, 14);
    runtime.cycleHeight = runtime.symbolCount * runtime.rowStep;
    runtime.speedPerMs = (runtime.cycleHeight * 6) / config.motion.spinDuration;
    runtime.boardBaseWidth = resolvedLayout.reelGroupWidth;
    runtime.boardBaseHeight = resolvedLayout.reelGroupHeight;
    runtime.bounceOffset = resolvedLayout.bounceOffset;

    const perReelStopEnd = config.motion.startDelays.map(
      (startDelay, i) =>
        startDelay +
        config.motion.spinDuration +
        config.motion.stopDelays[i] +
        config.motion.stopDuration +
        config.motion.settleDuration
    );
    runtime.totalTimelineDuration = Math.max(...perReelStopEnd);
  }

  function createReel(index, seedState = null) {
    const reel = document.createElement("div");
    reel.className = "reel";
    reel.style.width = `${resolvedLayout.symbolBox}px`;
    reel.style.left = `${index * (resolvedLayout.symbolBox + resolvedLayout.reelGap)}px`;
    reel.style.top = "0px";

    const viewport = document.createElement("div");
    viewport.className = "reel__viewport";
    const baseHeight = resolvedLayout.reelGroupHeight;
    const topInset = 0;
    const bottomInset = 0;
    const sideInset = 0;
    const viewportHeight = Math.max(24, baseHeight - topInset - bottomInset);
    const viewportWidth = Math.max(24, resolvedLayout.symbolBox - sideInset * 2);
    viewport.style.height = `${viewportHeight}px`;
    viewport.style.width = `${viewportWidth}px`;
    viewport.style.marginTop = `${topInset}px`;
    viewport.style.marginBottom = `${bottomInset}px`;
    viewport.style.marginLeft = `${sideInset}px`;
    viewport.style.marginRight = `${sideInset}px`;

    const strip = document.createElement("div");
    strip.className = "reel__strip";

    const poolSize = getSymbolPool().length;
    const totalCells = STRIP_REPEAT_COUNT * runtime.symbolCount;
    const baseSequence = canReuseBaseSequence(seedState?.baseSequence, poolSize, totalCells)
      ? [...seedState.baseSequence]
      : buildNoImmediateRepeatSequence(totalCells, poolSize, {
          excludedIndex: poolSize > 1 ? getClampedTargetSymbolIndex() : -1,
        });
    const mediaEls = [];

    for (let repeat = 0; repeat < STRIP_REPEAT_COUNT; repeat += 1) {
      for (let i = 0; i < runtime.symbolCount; i += 1) {
        const sequenceIndex = repeat * runtime.symbolCount + i;
        const symbol = document.createElement("div");
        symbol.className = "reel__symbol";
        symbol.style.height = `${runtime.rowStep}px`;
        symbol.style.width = `${resolvedLayout.symbolBox}px`;

        const media = document.createElement("div");
        media.className = "reel__symbol-media";
        media.style.width = `${resolvedLayout.symbolBox}px`;
        media.style.height = `${resolvedLayout.symbolBox}px`;
        renderSymbolMedia(media, baseSequence[sequenceIndex]);
        mediaEls.push(media);
        symbol.appendChild(media);
        strip.appendChild(symbol);
      }
    }
    viewport.appendChild(strip);
    reel.appendChild(viewport);
    reelsRoot.appendChild(reel);

    return createReelRuntimeState(baseSequence, index, strip, mediaEls);
  }

  function renderStripPosition(stripEl, offset) {
    if (!stripEl) return;
    const wrappedOffset = ((offset % runtime.cycleHeight) + runtime.cycleHeight) % runtime.cycleHeight;
    const translateY = -runtime.cycleHeight + DOWNWARD_SIGN * wrappedOffset;
    stripEl.style.transform = `translateY(${translateY}px)`;
  }

  function updateReel(reelState, reelTime, deltaMs, reelIndex = reelStates.indexOf(reelState)) {
    if (reelTime < reelState.startDelay) return "waiting";

    if (reelTime < reelState.stopStartTime) {
      const spinDuration = Math.max(1, reelState.stopStartTime - reelState.startDelay);
      const spinElapsed = reelTime - reelState.startDelay;
      const spinProgress = Math.min(Math.max(spinElapsed / spinDuration, 0), 1);
      const speedMultiplier = getSpinSpeedMultiplier(spinProgress);
      if (!reelState.landingPreloaded) {
        const landingLeadRows = getLandingLeadRows();
        const currentSpeed = Math.max(0.01, runtime.speedPerMs * speedMultiplier);
        const prepLeadMs = Math.max(140, ((landingLeadRows + 1) * runtime.rowStep) / currentSpeed);
        if (reelState.stopStartTime - reelTime <= prepLeadMs) {
          reelState.targetOffset = getAlignedStopOffset(projectOffsetAtStopStart(reelState, reelTime));
          prepareLandingPatternForReel(reelState, reelIndex, "spin");
          reelState.landingPreloaded = true;
        }
      }
      reelState.offset += runtime.speedPerMs * speedMultiplier * deltaMs * DOWNWARD_SIGN;
      if (reelState.stripEl) {
        renderStripPosition(reelState.stripEl, reelState.offset);
      }
      return "spinning";
    }

    if (!reelState.stopStarted) {
      reelState.stopStarted = true;
      reelState.stopStartOffset = reelState.offset;
      reelState.targetOffset = getAlignedStopOffset(reelState.offset);
      reelState.overshootOffset =
        reelState.targetOffset + DOWNWARD_SIGN * runtime.bounceOffset;
      prepareLandingPatternForReel(reelState, reelIndex, "stop");
    }

    const afterStopStart = reelTime - reelState.stopStartTime;
    if (afterStopStart < config.motion.stopDuration) {
      const p = config.motion.stopDuration === 0 ? 1 : afterStopStart / config.motion.stopDuration;
      const eased = applyEasing("easeOutCubic", p);
      const nextOffset =
        reelState.stopStartOffset +
        (reelState.overshootOffset - reelState.stopStartOffset) * eased;
      renderStripPosition(reelState.stripEl, nextOffset);
      reelState.offset = nextOffset;
      return "stopping";
    }

    const settleElapsed = afterStopStart - config.motion.stopDuration;
    if (settleElapsed < config.motion.settleDuration) {
      const p =
        config.motion.settleDuration === 0 ? 1 : settleElapsed / config.motion.settleDuration;
      const eased = Math.sin((p * Math.PI) / 2);
      const nextOffset =
        reelState.overshootOffset +
        (reelState.targetOffset - reelState.overshootOffset) * eased;
      renderStripPosition(reelState.stripEl, nextOffset);
      reelState.offset = nextOffset;
      return "stopping";
    }

    reelState.offset = reelState.targetOffset;
    renderStripPosition(reelState.stripEl, reelState.targetOffset);
    return "stopped";
  }

  function getMainStateFromStatuses(statuses) {
    if (!Array.isArray(statuses) || statuses.length === 0) {
      return "Idle";
    }
    if (statuses.every((status) => status === "stopped")) {
      return "Stopped";
    }
    if (statuses.some((status) => status === "stopping")) {
      return "Stopping";
    }
    if (statuses.some((status) => status === "spinning")) {
      return "Playing";
    }
    if (statuses.some((status) => status === "waiting")) {
      return "Starting";
    }
    return "Idle";
  }

  function advanceReelStatesToElapsed(states, fromElapsed, toElapsed) {
    let currentElapsed = fromElapsed;
    let statuses = [];

    while (currentElapsed + 1e-6 < toElapsed) {
      const deltaMs = Math.min(SIMULATION_STEP_MS, toElapsed - currentElapsed);
      const reelTime = currentElapsed + deltaMs;
      statuses = states.map((reelState, index) => updateReel(reelState, reelTime, deltaMs, index));
      currentElapsed = reelTime;
    }

    return statuses;
  }

  function setSceneToElapsed(targetElapsed, mode = animationMode) {
    const clampedElapsed = clampNumber(targetElapsed, 0, runtime.totalTimelineDuration);
    reelStates.forEach((reelState, index) => {
      resetReelRuntimeState(reelState, index);
    });

    const statuses = advanceReelStatesToElapsed(reelStates, 0, clampedElapsed);
    elapsedMs = clampedElapsed;
    simulatedElapsedMs = clampedElapsed;

    const computedState =
      clampedElapsed <= 0 ? "Idle" : getMainStateFromStatuses(statuses) || lastKnownMainState;
    const timelineLabel =
      mode === "paused"
        ? "Paused"
        : mode === "idle" && clampedElapsed <= 0
          ? "Idle"
          : clampedElapsed >= runtime.totalTimelineDuration || computedState === "Stopped"
            ? "Stopped"
            : computedState;

    lastKnownMainState = computedState === "Idle" ? timelineLabel : computedState;
    updateTimeline(timelineLabel);

    if (timelineLabel === "Stopped") {
      animationMode = "stopped";
    } else if (mode === "paused") {
      animationMode = "paused";
    } else if (mode === "playing") {
      animationMode = "playing";
    } else {
      animationMode = "idle";
    }
  }

  function capturePlaybackSnapshot() {
    return {
      mode: animationMode,
      elapsed: elapsedMs,
    };
  }

  function restorePlaybackSnapshot(snapshot) {
    const desiredMode = snapshot?.mode || "idle";
    const desiredElapsed = desiredMode === "idle" ? 0 : snapshot?.elapsed ?? 0;

    stopLoop();
    setSceneToElapsed(desiredElapsed, desiredMode);

    if (desiredMode === "playing" && animationMode === "playing") {
      frameId = window.requestAnimationFrame(tick);
    }
  }

  function updateTimeline(mainState) {
    const duration = Math.max(runtime.totalTimelineDuration, 0);
    const progress = duration === 0 ? 0 : Math.min(elapsedMs / duration, 1);
    timelineState.textContent = mainState;
    timelineDuration.textContent = formatDuration(duration);
    timelineProgressText.textContent = `${Math.round(progress * 100)}%`;
    timelineProgressFill.style.width = `${progress * 100}%`;

    const playBtn = document.getElementById("btn-play");
    if (playBtn) {
      playBtn.classList.toggle("is-playing", animationMode === "playing");
    }
  }

  function tick(now) {
    if (lastFrameTime == null) {
      lastFrameTime = now;
    }

    const frameDeltaMs = Math.min(now - lastFrameTime, 40);
    lastFrameTime = now;
    const nextElapsed = Math.min(elapsedMs + frameDeltaMs, runtime.totalTimelineDuration);
    const statuses = advanceReelStatesToElapsed(reelStates, simulatedElapsedMs, nextElapsed);
    elapsedMs = nextElapsed;
    simulatedElapsedMs = nextElapsed;

    const mainState =
      nextElapsed >= runtime.totalTimelineDuration ? "Stopped" : getMainStateFromStatuses(statuses);
    if (mainState === "Stopped") {
      animationMode = "stopped";
      lastKnownMainState = "Stopped";
      updateTimeline("Stopped");
      stopLoop();
      return;
    }

    lastKnownMainState = mainState;
    updateTimeline(mainState);
    frameId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (frameId != null) {
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }
    lastFrameTime = null;
  }

  function reset(options = {}) {
    const shouldResetStartDelays = options.resetStartDelays === true;

    if (shouldResetStartDelays) {
      config.motion.startDelays = [...DEFAULT_START_DELAYS];
      syncControlInputs();
    }
    recalculateRuntime();
    restorePlaybackSnapshot({ mode: "idle", elapsed: 0 });
  }

  function play() {
    if (animationMode === "playing") return;

    if (animationMode === "stopped" || animationMode === "idle") {
      setSceneToElapsed(0, "playing");
    } else {
      animationMode = "playing";
      updateTimeline(lastKnownMainState === "Idle" ? "Starting" : lastKnownMainState);
    }

    stopLoop();
    frameId = window.requestAnimationFrame(tick);
  }

  function pause() {
    if (animationMode !== "playing") return;
    animationMode = "paused";
    stopLoop();
    updateTimeline("Paused");
  }

  function buildReels(seedStates = []) {
    reelsRoot.innerHTML = "";
    reelsRoot.style.width = `${resolvedLayout.reelGroupWidth}px`;
    reelsRoot.style.height = `${resolvedLayout.reelGroupHeight}px`;
    boardStage.style.width = `${resolvedLayout.templateWidth}px`;
    boardStage.style.height = `${resolvedLayout.templateHeight}px`;
    reelStates = Array.from({ length: REEL_COUNT }, (_, i) => createReel(i, seedStates[i]));
    renderBoardFrame();
    applyBoardAlignment();
  }

  function refreshAlignmentPreview(resumeIfPlaying) {
    const snapshot = capturePlaybackSnapshot();
    const seedStates = [...reelStates];
    if (!resumeIfPlaying && snapshot.mode === "playing") {
      snapshot.mode = "paused";
    }
    recalculateRuntime();
    ensureEndingLayout();
    buildReels(seedStates);
    restorePlaybackSnapshot(snapshot);
  }

  function applyConfigAndRebuild() {
    const snapshot = capturePlaybackSnapshot();
    const seedStates = [...reelStates];

    readControls();
    syncControlInputs();
    recalculateRuntime();
    ensureEndingLayout();

    buildReels(seedStates);
    restorePlaybackSnapshot(snapshot);
  }

  function bindControls() {
    const pairRules = [
      {
        range: controlEls.reelGap,
        number: controlEls.reelGapNum,
        softMin: -40,
        softMax: 120,
        hardMin: -60,
        hardMax: 420,
        digits: 0,
      },
      {
        range: controlEls.symbolScale,
        number: controlEls.symbolScaleNum,
        softMin: 0.25,
        softMax: 2.4,
        hardMin: MIN_SYMBOL_SCALE,
        hardMax: 4.0,
        digits: 2,
      },
      {
        range: controlEls.rowGap,
        number: controlEls.rowGapNum,
        softMin: -80,
        softMax: 160,
        hardMin: -160,
        hardMax: 240,
        digits: 0,
      },
      {
        range: controlEls.boardScale,
        number: controlEls.boardScaleNum,
        softMin: 0.5,
        softMax: 3.0,
        hardMin: 0.1,
        hardMax: 8.0,
        digits: 2,
      },
      {
        range: controlEls.boardOffsetX,
        number: controlEls.boardOffsetXNum,
        softMin: -80,
        softMax: 80,
        hardMin: -500,
        hardMax: 500,
        digits: 0,
      },
      {
        range: controlEls.boardOffsetY,
        number: controlEls.boardOffsetYNum,
        softMin: -80,
        softMax: 80,
        hardMin: -500,
        hardMax: 500,
        digits: 0,
      },
      {
        range: controlEls.reelGroupOffsetY,
        number: controlEls.reelGroupOffsetYNum,
        softMin: -720,
        softMax: 720,
        hardMin: -2600,
        hardMax: 2600,
        digits: 0,
      },
      {
        range: controlEls.visibleRows,
        number: controlEls.visibleRowsNum,
        softMin: 2,
        softMax: 6,
        hardMin: 1,
        hardMax: 20,
        digits: 0,
        integer: true,
      },
      {
        range: controlEls.spinDuration,
        number: controlEls.spinDurationNum,
        softMin: 1200,
        softMax: 5000,
        hardMin: 100,
        hardMax: 20000,
        digits: 0,
      },
      {
        range: controlEls.burstStartPoint,
        number: controlEls.burstStartPointNum,
        softMin: 10,
        softMax: 90,
        hardMin: 0,
        hardMax: 100,
        digits: 0,
      },
      {
        range: controlEls.burstMultiplier,
        number: controlEls.burstMultiplierNum,
        softMin: 1.0,
        softMax: 4.0,
        hardMin: 0.2,
        hardMax: 10.0,
        digits: 2,
      },
      {
        range: controlEls.bounceAmount,
        number: controlEls.bounceAmountNum,
        softMin: 4,
        softMax: 24,
        hardMin: 0,
        hardMax: 200,
        digits: 0,
      },
      {
        range: controlEls.stopDuration,
        number: controlEls.stopDurationNum,
        softMin: 120,
        softMax: 600,
        hardMin: 0,
        hardMax: 5000,
        digits: 0,
      },
      {
        range: controlEls.settleDuration,
        number: controlEls.settleDurationNum,
        softMin: 140,
        softMax: 800,
        hardMin: 0,
        hardMax: 5000,
        digits: 0,
      },
    ];

    pairRules.forEach((pair) => {
      pair.currentMin = pair.softMin;
      pair.currentMax = pair.softMax;
      pair.range.min = `${pair.currentMin}`;
      pair.range.max = `${pair.currentMax}`;
    });

    function syncPair(pair, source) {
      const raw = source.value;
      let clamped = clampNumber(raw, pair.hardMin, pair.hardMax);
      if (pair.integer) {
        clamped = Math.round(clamped);
      }

      if (clamped < pair.currentMin) {
        pair.currentMin = clamped;
        pair.range.min = `${pair.currentMin}`;
      }

      if (clamped > pair.currentMax) {
        pair.currentMax = clamped;
        pair.range.max = `${pair.currentMax}`;
      }

      const value =
        pair.digits === 0 ? `${Math.round(clamped)}` : clamped.toFixed(pair.digits);
      pair.range.value = value;
      pair.number.value = value;
      applyConfigAndRebuild();
    }

    pairRules.forEach((pair) => {
      pair.range.addEventListener("input", () => syncPair(pair, pair.range));
      pair.range.addEventListener("change", () => syncPair(pair, pair.range));
      pair.number.addEventListener("input", () => syncPair(pair, pair.number));
      pair.number.addEventListener("change", () => syncPair(pair, pair.number));
    });

    [...controlEls.startDelays, ...controlEls.stopDelays].forEach((input) => {
      input.addEventListener("input", applyConfigAndRebuild);
      input.addEventListener("change", applyConfigAndRebuild);
    });

    controlEls.debugGuides.addEventListener("change", applyConfigAndRebuild);
    controlEls.canvasTemplate.addEventListener("change", applyConfigAndRebuild);
    controlEls.startEasing.addEventListener("change", applyConfigAndRebuild);
    controlEls.stopEasing.addEventListener("change", applyConfigAndRebuild);
  }

  function bindAlignmentActions() {
    autoFitBoardBtn.addEventListener("click", () => {
      const stageWidth = reelsRoot.offsetWidth || 1;
      const stageHeight = reelsRoot.offsetHeight || 1;
      let boardRatio = stageWidth / stageHeight;
      const currentFrameImg = boardFrameMedia.querySelector("img");
      if (currentFrameImg && currentFrameImg.naturalWidth > 0 && currentFrameImg.naturalHeight > 0) {
        boardRatio = currentFrameImg.naturalWidth / currentFrameImg.naturalHeight;
      }

      const stageRatio = stageWidth / stageHeight;
      const fitScale =
        boardRatio >= stageRatio
          ? stageHeight / (stageWidth / boardRatio)
          : stageWidth / (stageHeight * boardRatio);

      config.layout.boardScale = Number(clampNumber(fitScale, 0.1, 8).toFixed(2));
      config.layout.boardOffsetX = 0;
      config.layout.boardOffsetY = 0;
      syncControlInputs();
      refreshAlignmentPreview(true);
    });

    resetAlignmentBtn.addEventListener("click", () => {
      config.layout.boardScale = 1.0;
      config.layout.boardOffsetX = 0;
      config.layout.boardOffsetY = 0;
      config.layout.reelGap = 10;
      config.layout.reelGroupOffsetY = 0;
      config.layout.symbolScale = 1.0;
      config.layout.rowGap = 0;
      config.layout.debugGuides = false;
      syncControlInputs();
      refreshAlignmentPreview(true);
    });

    reshuffleEndingBtn.addEventListener("click", () => {
      buildEndingLayout();
      reelStates.forEach((reelState) => {
        reelState.stackApplied = false;
      });
      refreshAlignmentPreview(false);
    });
  }

  function applyPatternChange(patternKey) {
    config.motion.pattern = PATTERN_DEFINITIONS[patternKey] ? patternKey : "v";
    updatePatternUi();
    buildEndingLayout();
    refreshAlignmentPreview(false);
  }

  function bindPatternActions() {
    controlEls.patternSelect.addEventListener("change", () => {
      applyPatternChange(controlEls.patternSelect.value);
    });

    const patternCards = document.getElementById("pattern-cards");
    if (patternCards) {
      patternCards.addEventListener("click", (event) => {
        const card = event.target.closest(".pattern-card");
        if (!card || !card.dataset.pattern) return;
        applyPatternChange(card.dataset.pattern);
      });
    }
  }

  function bindExportActions() {
    controlEls.exportVideo.addEventListener("click", exportCurrentPreviewWebm);
  }

  function bindShortcuts() {
    document.addEventListener("keydown", (event) => {
      if (event.code !== "Space") return;
      if (event.repeat) return;

      const active = document.activeElement;
      const isTextEntryTarget =
        active instanceof HTMLElement &&
        (active.matches("input, select, textarea") ||
          active.isContentEditable ||
          active.closest('[contenteditable="true"], [contenteditable="plaintext-only"]'));
      if (isTextEntryTarget) {
        return;
      }

      event.preventDefault();
      if (animationMode === "playing") {
        pause();
      } else if (animationMode === "idle" || animationMode === "paused" || animationMode === "stopped") {
        play();
      }
    });
  }

  function bindAssetInputs() {
    framePreview.addEventListener("click", () => {
      controlEls.frameImage.value = "";
    });

    framePreview.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      controlEls.frameImage.value = "";
      controlEls.frameImage.click();
    });

    controlEls.frameImage.addEventListener("change", () => {
      const file = controlEls.frameImage.files && controlEls.frameImage.files[0];
      setFrameAsset(file || null);
      renderAssetPanel();
      applyConfigAndRebuild();
    });

    controlEls.symbolImages.addEventListener("change", () => {
      const files = controlEls.symbolImages.files
        ? Array.from(controlEls.symbolImages.files)
        : [];
      addSymbolAssets(files);
      controlEls.symbolImages.value = "";
      renderAssetPanel();
      applyConfigAndRebuild();
    });

    frameRemoveBtn.addEventListener("click", () => {
      setFrameAsset(null);
      controlEls.frameImage.value = "";
      renderAssetPanel();
      applyConfigAndRebuild();
    });

    symbolsClearBtn.addEventListener("click", () => {
      clearSymbolAssets();
      normalizeTargetSymbolIndex();
      renderAssetPanel();
      applyConfigAndRebuild();
    });

    symbolList.addEventListener("click", (event) => {
      const target = event.target;
      if (target instanceof HTMLButtonElement) {
        if (!target.dataset.index) return;
        removeSymbolAsset(Number(target.dataset.index));
        normalizeTargetSymbolIndex();
        renderAssetPanel();
        applyConfigAndRebuild();
        return;
      }

      const item = target instanceof HTMLElement ? target.closest(".asset-symbol-item") : null;
      if (!(item instanceof HTMLElement) || !item.dataset.symbolIndex) return;
      config.motion.targetSymbolIndex = Number(item.dataset.symbolIndex);
      renderAssetPanel();
      applyConfigAndRebuild();
    });
  }

  function getVisibleSymbolsForReel(reelState) {
    const pool = getSymbolPool();
    const visibleStartIndex = getVisibleSequenceStartIndex(reelState.offset);

    return Array.from({ length: config.layout.visibleRows }, (_, rowIndex) => {
      const sequenceIndex = wrapSequenceIndex(visibleStartIndex + rowIndex);
      const symbolIndex = reelState.sequence[sequenceIndex];
      const symbol = pool[symbolIndex];

      return {
        rowIndex,
        symbolIndex,
        label: symbol ? symbol.label : "",
      };
    });
  }

  function getVisibleGridSnapshot() {
    return reelStates.map((reelState, reelIndex) => ({
      reelIndex,
      landingRowIndex: getLandingRowIndex(reelIndex),
      symbols: getVisibleSymbolsForReel(reelState),
    }));
  }

  function getDebugSnapshot() {
    return {
      config: JSON.parse(JSON.stringify(config)),
      runtime: JSON.parse(JSON.stringify(runtime)),
      resolvedLayout: JSON.parse(JSON.stringify(resolvedLayout)),
      animationMode,
      elapsedMs,
      simulatedElapsedMs,
      visibleGrid: getVisibleGridSnapshot(),
      endingState: {
        fillerRowsByReel: endingState.fillerRowsByReel.map((rows) => [...rows]),
        signature: endingState.signature,
      },
      dom: {
        boardFrameTransform: boardFrameMedia.style.transform,
        reelsLeft: reelsRoot.style.left,
        reelsTop: reelsRoot.style.top,
        reelsTransform: reelsRoot.style.transform,
      },
    };
  }

  btnPlay.addEventListener("click", () => {
    if (animationMode === "playing") {
      pause();
    } else {
      play();
    }
  });
  btnPause.addEventListener("click", pause);
  btnReset.addEventListener("click", reset);

  bindControls();
  bindAlignmentActions();
  bindPatternActions();
  bindExportActions();
  bindAssetInputs();
  bindShortcuts();
  updatePatternUi();
  renderAssetPanel();
  applyConfigAndRebuild();
  window.__slotMotionDebug = {
    getSnapshot: getDebugSnapshot,
    getVisibleGridSnapshot,
    setSceneToElapsed: (targetElapsed, mode = "paused") => {
      setSceneToElapsed(targetElapsed, mode);
      return getDebugSnapshot();
    },
    play: () => play(),
    pause: () => pause(),
    reset: () => reset(),
    exportCurrentPreviewWebm: () => exportCurrentPreviewWebm(),
  };
  window.addEventListener("resize", applyBoardAlignment);

  window.addEventListener("beforeunload", () => {
    if (assetState.frameAsset) {
      revokeUrl(assetState.frameAsset.url);
    }
    if (assetState.symbolAssets.length > 0) {
      assetState.symbolAssets.forEach((asset) => revokeUrl(asset.url));
    }
  });
})();
