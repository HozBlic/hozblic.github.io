let objMistriaDataPlanner;
let objMistriaDataPlannerDefault = objBuild.objMistriaDataPlannerDefault;
let arrDefaultElements = []

const arrGrassFixCoord = objBuild.arrGrassFixCoord
let objItemsPlanner = {}
let objItemNames = {};

let strMode = 'selection_mode'; // drawing_mode, dragging_mode, selection_mode

let objSurfaceBrush = null;
let intCurrentlyDrawing = false;
let strCurrentDirection = false;
let strCurrentColor = false;

let intSaveSlot = 0;
let strActiveLocation = 'farm';
let objRoomPlanner = null;
let objLocationVersions = {};
let arrVersions = [];
let intCurrentVersion = 0;
const intAllowedVersions = 15;

let bolIsDragging = false;
let bolIsDraggingSection = false;

let bolSectionLeftStartCell = false;
let bolMoveHistoryOpen = false;
let objDraggingSectionOffset = { x: 0, y: 0 };
let bolPreventDrawing = false;
let bolPickup = false;
let objStartCellCoord = { x: 0, y: 0 };
let objStartOffset = { x: 0, y: 0 };
let objPrevCellCoord = { x: 0, y: 0 };
let objSelectionSection = false;
let objSelectionItems = false;
let objNameDict = {};
let arrChecklistItems = [];

let lastMousePosition = { x: 0, y: 0 };

const intGridCellSize = 16 / 2;
let objGrid = {
    x: 138 * 2,
    y: 103 * 2
}
let objCanvasDefault = {
    width: objGrid.x * intGridCellSize,
    height: objGrid.y * intGridCellSize
}
let objMinimapWrapperSize = {
    w: 230,
    h: objGrid.y * 230 / objGrid.x
}
let objSpriteCategories;


let intMultiplierCanvas = 1;
const intMaxSize = 5; //5 times the original picture

let objKeyItemDict = null;
let objItemKeyDict = null;

let objSoilIndex = {}


let objZindex_Items = null;
let arrGrid_Collision = null;
let arrGrid_Diggable = null;
let arrGrid_DiggableFarm = null;
let arrGrid_RoomFloor = null;
let arrGrid_RoomWall = null;
let arrGrid_GreenhouseCrop = null;

let objPlannerDiv;
let objPIXIapp;
let sprites = null;
const mapRoomSurfaceSources = new Map();

let mapRoomSurfaceContainers = new Map();
let objSurfacePreview = null;

let objPagePointer = null;
let strSurfacePreviewKey = '';
let intSurfaceDrawToken = 0;
let intSurfacePreviewToken = 0;
let objFarmSceneryManifest = null;
let objFarmExteriorAtlas = null;
let bolFarmScenerySpritesLoaded = false;
let objGraphics_Grid = null;
let objGraphics_subGrid = null;
let objCursorFootprintGraphics = null;
let arrHighlightSprites = [];
let objContainer_Wrapper = null;

let objGridCombined = {
    'main_corner': Array.from({ length: objGrid.y }, () => Array.from({ length: objGrid.x }, () => [])),
    'main_extend': Array.from({ length: objGrid.y }, () => Array.from({ length: objGrid.x }, () => [])),
    'cursor_corner': false,
}

let objContainers = {
    'background': null,
    'surfaces': null,
    'grassFix': null,
    'farmScenery': null,
    'lighting': null,
    'collision': null,
    'sprinkler': null,

    'ee': null,
    'grid': null,

    'cursor': null,
    'floorLabels': null,
}

const objZindex_Containers = {
    'background': 0,
    'surfaces': 1,
    'grassFix': 2,
    'farmScenery': 2.5,

    'ee': 3,
    'lighting': 3.5,

    'collision': 4,
    'sprinkler': 4.5,
    'grid': 5,

    'cursor': 6,
}

function getLocationConfig() {
    return objRoomPlanner?.rooms?.[strActiveLocation] || objRoomPlanner?.rooms?.farm;
}

const HOUSE_OVERVIEW_ID = 'farmhouse_all';
const HOUSE_OVERVIEW_GAP = 2;
const HOUSE_OVERVIEW_TILE = 2;
const HOUSE_OVERVIEW_FLOOR_GAP = HOUSE_OVERVIEW_TILE * 2;
const HOUSE_OVERVIEW_LABEL_BAND = 3;
const showNorthRoom = 0;

function isNorthRoomShown() {
    return showNorthRoom === 1;
}

const HIDDEN_PLANNER_LOCATIONS = new Set([
    'farmhouse',
    'farmhouse_north',
    'farmhouse_east',
    'farmhouse_west',
    'farmhouse_upper',
    'farmhouse_east_upper',
    'farmhouse_west_upper',
    'small_greenhouse',
    'large_greenhouse',
]);

function isPlannerLocationAvailable(locationId) {
    if (!objRoomPlanner?.rooms?.[locationId]) return false;
    if (HIDDEN_PLANNER_LOCATIONS.has(locationId)) return false;
    return true;
}

function resolvePlannerLocation(locationId) {
    const normalized = typeof locationId === 'string' ? locationId.trim() : locationId;
    if (!normalized) return 'farm';
    if (isPlannerLocationAvailable(normalized)) return normalized;
    if (HIDDEN_PLANNER_LOCATIONS.has(normalized) || normalized === HOUSE_OVERVIEW_ID) return HOUSE_OVERVIEW_ID;
    return 'farm';
}

function requestedPlannerLocationFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('location')) return null;
    return params.get('location');
}

function isHouseOverview(locationId = strActiveLocation) {
    return locationId === HOUSE_OVERVIEW_ID;
}

function getRoomDoorTiles(room) {
    return (room?.borderTiles || []).filter(([, , tileId]) => ROOM_DOOR_BORDER_IDS.has(tileId));
}

function getHouseOverviewRooms() {
    const main = objRoomPlanner.rooms.farmhouse;
    const west = objRoomPlanner.rooms.farmhouse_west;
    const east = objRoomPlanner.rooms.farmhouse_east;
    const north = objRoomPlanner.rooms.farmhouse_north;
    const gap = HOUSE_OVERVIEW_GAP;
    const tileSpan = 2;

    const mainDoors = getRoomDoorTiles(main);
    const westDoors = getRoomDoorTiles(west);
    const eastDoors = getRoomDoorTiles(east);
    const mainDoorY = Math.min(...mainDoors.map(([, y]) => y));
    const sideDoorY = Math.min(...westDoors.map(([, y]) => y));
    const sideShiftY = mainDoorY - sideDoorY;

    const westX = 0;
    const mainX = westX + Math.max(...westDoors.map(([x]) => x)) + tileSpan + gap;
    const eastX = mainX + Math.max(...mainDoors.map(([x]) => x)) + tileSpan + gap - Math.min(...eastDoors.map(([x]) => x));

    const upperY = HOUSE_OVERVIEW_LABEL_BAND;
    const upperBottom = Math.max(
        upperY + getRoomContentBounds(main).maxY,
        upperY + sideShiftY + getRoomContentBounds(west).maxY,
        upperY + sideShiftY + getRoomContentBounds(east).maxY,
    );
    const northBounds = getRoomContentBounds(north);
    const northY = upperBottom + HOUSE_OVERVIEW_FLOOR_GAP - northBounds.minY;
    const groundY = (isNorthRoomShown()
        ? northY + northBounds.maxY + HOUSE_OVERVIEW_FLOOR_GAP
        : upperBottom + HOUSE_OVERVIEW_FLOOR_GAP) - getRoomContentBounds(main).minY;
    const northX = mainX + Math.floor((main.width - north.width) / 2);

    return [
        { id: 'farmhouse_west_upper', x: westX, y: upperY + sideShiftY },
        { id: 'farmhouse_upper', x: mainX, y: upperY },
        { id: 'farmhouse_east_upper', x: eastX, y: upperY + sideShiftY },
        { id: 'farmhouse_north', x: northX, y: northY },
        { id: 'farmhouse_west', x: westX, y: groundY + sideShiftY },
        { id: 'farmhouse', x: mainX, y: groundY },
        { id: 'farmhouse_east', x: eastX, y: groundY + sideShiftY },
    ].filter(({ id }) => isNorthRoomShown() || id !== 'farmhouse_north');
}

function tileBounds(tiles) {
    if (!tiles?.length) return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    tiles.forEach(([x, y]) => {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
    });
    return { minX, maxX, minY, maxY };
}

function getRoomContentBounds(room) {
    const bounds = tileBounds([
        ...(room.blackTiles || []),
        ...(room.borderTiles || []),
        ...(room.floorTiles || []),
        ...(room.wallPlacementTiles || []),
    ]);
    if (!bounds) {
        return { minX: 0, minY: 0, maxX: room.width, maxY: room.height };
    }
    return {
        minX: bounds.minX,
        minY: bounds.minY,
        maxX: bounds.maxX + HOUSE_OVERVIEW_TILE,
        maxY: bounds.maxY + HOUSE_OVERVIEW_TILE,
    };
}

function tilesInBounds(tiles, box) {
    return (tiles || []).filter(([x, y]) => (
        x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY
    ));
}

function buildBlackFrame(box, tileId = 23) {
    const edge = 2;
    const bottom = 4;
    const tiles = [];
    for (let y = box.minY; y <= box.maxY; y += 2) {
        for (let x = box.minX; x <= box.maxX; x += 2) {
            if (
                x <= box.minX + edge
                || x >= box.maxX - edge
                || y <= box.minY + edge
                || y >= box.maxY - bottom
            ) {
                tiles.push([x, y, tileId]);
            }
        }
    }
    return tiles;
}

const ROOM_DOOR_BORDER_IDS = new Set([
    50, 51, 52, 53, 54, 55,
    60, 61, 62, 63, 64, 65,
    70, 71, 72, 73, 74, 75,
]);

function trimHouseRoomBlackBorders(config) {
    const tiles = config?.blackTiles;
    if (!tiles?.length || config.group !== 'House') return;

    const fillTiles = tiles.filter(([, , tileId]) => tileId === 0);
    if (!fillTiles.length) return;

    const outlineTiles = (config.borderTiles || []).filter(([, , tileId]) => (
        tileId && !ROOM_DOOR_BORDER_IDS.has(tileId)
    ));
    const border = tileBounds(outlineTiles) || tileBounds(fillTiles);
    config.floorTiles = tilesInBounds(config.floorTiles, border);
    config.wallPlacementTiles = tilesInBounds(config.wallPlacementTiles, border);
    config.blackTiles = buildBlackFrame({
        minX: border.minX - 2,
        maxX: border.maxX + 2,
        minY: border.minY - 2,
        maxY: border.maxY + 4,
    });
}

function trimAllHouseBlackBorders() {
    Object.values(objRoomPlanner.rooms || {}).forEach(trimHouseRoomBlackBorders);
}

function farmAspectUnits() {
    const farm = objRoomPlanner.rooms.farm;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const divisor = gcd(farm.width, farm.height);
    return { x: farm.width / divisor, y: farm.height / divisor };
}

function expandToFarmAspect(width, height) {
    const unit = farmAspectUnits();
    const scale = Math.max(Math.ceil(width / unit.x), Math.ceil(height / unit.y));
    return { width: unit.x * scale, height: unit.y * scale };
}

function registerHouseOverviewRoom() {
    if (!objRoomPlanner?.rooms?.farmhouse || objRoomPlanner.rooms[HOUSE_OVERVIEW_ID]) return;
    let contentWidth = 0;
    let contentHeight = 0;
    getHouseOverviewRooms().forEach(({ id, x, y }) => {
        const bounds = getRoomContentBounds(objRoomPlanner.rooms[id]);
        contentWidth = Math.max(contentWidth, x + bounds.maxX);
        contentHeight = Math.max(contentHeight, y + bounds.maxY);
    });
    const size = expandToFarmAspect(contentWidth, contentHeight);
    objRoomPlanner.rooms[HOUSE_OVERVIEW_ID] = {
        label: 'House: All rooms',
        group: 'House',
        category: 'player_home',
        width: size.width,
        height: size.height,
        contentWidth,
        contentHeight,
        surfaces: true,
        overview: true,
    };
}

function getOverviewRoomAt(x, y) {
    return getHouseOverviewRooms().find(({ id, x: originX, y: originY }) => {
        const bounds = getRoomContentBounds(objRoomPlanner.rooms[id]);
        return x >= originX + bounds.minX && x < originX + bounds.maxX
            && y >= originY + bounds.minY && y < originY + bounds.maxY;
    }) || null;
}

function getSurfaceRooms() {
    if (isHouseOverview()) return getHouseOverviewRooms();
    return getLocationConfig()?.surfaces ? [{ id: strActiveLocation, x: 0, y: 0 }] : [];
}

function getSurfaceRoomAt(x, y) {
    if (isHouseOverview()) return getOverviewRoomAt(x, y);
    if (!getLocationConfig()?.surfaces || x < 0 || y < 0 || x >= objGrid.x || y >= objGrid.y) return null;
    return { id: strActiveLocation, x: 0, y: 0 };
}

function getOverviewLayout() {
    const merged = {};
    getHouseOverviewRooms().forEach(({ id, x: originX, y: originY }) => {
        const layout = objMistriaDataPlanner.layout[intSaveSlot][id] || {};
        Object.entries(layout).forEach(([directionColor, items]) => {
            merged[directionColor] ??= {};
            Object.entries(items).forEach(([itemIndex, coords]) => {
                merged[directionColor][itemIndex] ??= [];
                coords.forEach(([x, y]) => {
                    merged[directionColor][itemIndex].push([x + originX, y + originY]);
                });
            });
        });
    });
    return merged;
}

function getOverviewSnapshot() {
    const snapshot = {};
    getHouseOverviewRooms().forEach(({ id }) => {
        snapshot[id] = JSON.parse(JSON.stringify(objMistriaDataPlanner.layout[intSaveSlot][id] || {}));
    });
    return snapshot;
}

function applyOverviewSnapshot(snapshot) {
    getHouseOverviewRooms().forEach(({ id }) => {
        objMistriaDataPlanner.layout[intSaveSlot][id] = JSON.parse(JSON.stringify(snapshot?.[id] || {}));
    });
}

function getHistoryPayload() {
    return isHouseOverview() ? getOverviewSnapshot() : getActiveLayout();
}

function createHistorySnapshot() {
    const surfaces = {};
    getSurfaceRooms().forEach(({ id }) => {
        const { flooring, wallpaper } = objMistriaDataPlanner.locations?.[id] || {};
        surfaces[id] = { flooring, wallpaper };
    });
    return JSON.parse(JSON.stringify({ layout: getHistoryPayload(), surfaces }));
}


function applyHistorySurfaces(surfaces) {
    return getSurfaceRooms().filter(({ id }) => {
        const saved = surfaces?.[id];
        if (!saved) return false;
        objMistriaDataPlanner.locations[id] ??= {};
        const state = objMistriaDataPlanner.locations[id];
        const bolChanged = state.flooring !== saved.flooring || state.wallpaper !== saved.wallpaper;
        state.flooring = saved.flooring;
        state.wallpaper = saved.wallpaper;
        return bolChanged;
    });
}

function flattenOverviewSnapshot(snapshot) {
    const merged = {};
    getHouseOverviewRooms().forEach(({ id, x: originX, y: originY }) => {
        Object.entries(snapshot?.[id] || {}).forEach(([directionColor, items]) => {
            merged[directionColor] ??= {};
            Object.entries(items || {}).forEach(([itemIndex, coords]) => {
                if (!Array.isArray(coords)) return;
                merged[directionColor][itemIndex] ??= [];
                coords.forEach(([x, y]) => {
                    merged[directionColor][itemIndex].push([x + originX, y + originY]);
                });
            });
        });
    });
    return merged;
}

function offsetRoomCells(cells, originX, originY) {
    return (cells || []).map(([x, y, ...rest]) => [x + originX, y + originY, ...rest]);
}

function getPlannerSeason() {
    return getLocationConfig()?.group === 'Greenhouse'
        ? 'spring'
        : objMistriaDataPlanner.season;
}

function getActiveLayout() {
    objMistriaDataPlanner.layout[intSaveSlot] ??= {};
    if (isHouseOverview()) {
        return getOverviewLayout();
    }
    objMistriaDataPlanner.layout[intSaveSlot][strActiveLocation] ??= {};
    return objMistriaDataPlanner.layout[intSaveSlot][strActiveLocation];
}

function getDisplayedGridSize(config) {
    if (config?.group === 'House' && !config.overview) {
        const bounds = getRoomContentBounds(config);
        return { x: bounds.maxX, y: bounds.maxY };
    }
    return { x: config.width, y: config.height };
}

function updateGridDimensions() {
    const config = getLocationConfig();
    objGrid = getDisplayedGridSize(config);
    objCanvasDefault = {
        width: objGrid.x * intGridCellSize,
        height: objGrid.y * intGridCellSize,
    };
    objMinimapWrapperSize = {
        w: 230,
        h: objGrid.y * 230 / objGrid.x,
    };
    $('#minimap_wrapper').css('height', `${objMinimapWrapperSize.h}px`);
}

function addTestData(intTest) {
    const intCurrentlyDrawingSoil = objMistriaDataPlanner.options.has('mode_wet') ? objSoilIndex.wetSoil : objSoilIndex.soil;
    let objSection = {}
    switch (intTest) {
        case 1: //add test soil in front of the house
            var intRows = 7;
            var intColumns = 9;

            var intStartX = 46;
            var intStartY = 23;

            var intCurrentlyDrawingTemp = objItemKeyDict['snow_peas'][0];

            objSection = {
                x0: intStartX * 2 + 0 * 2,
                x1: intStartX * 2 + (intColumns - 1) * 2,
                y0: intStartY * 2 + 0 * 2,
                y1: intStartY * 2 + (intRows - 1) * 2,
            }

            for (let y = 0; y < intRows; y++) {
                for (let x = 0; x < intColumns; x++) {
                    switch (true) {
                        case (y == 0 && x == 0):
                        case (y == 0 && x == intColumns - 1):
                        case (y == intRows - 1 && x == 0):
                        case (y == intRows - 1 && x == intColumns - 1):
                            break;
                        default:
                            const tempX = intStartX * 2 + x * 2;
                            const tempY = intStartY * 2 + y * 2;

                            const objSectionCell = { x0: tempX, y0: tempY, x1: tempX + 2, y1: tempY + 2 };
                            const spriteCrop = getSprite(intCurrentlyDrawingTemp, [0, 0, 0, 0, 0, 0, 0, 0]);
                            sprite.eventMode = 'static';

                            spriteCrop.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                            spriteCrop.zIndex = getZindexbySpriteIndex(intCurrentlyDrawingTemp, tempY, spriteCrop);

                            clearSection(objSectionCell);
                            objGridCombined.main_corner[tempY][tempX][intCurrentlyDrawingTemp] = { 'sprite': spriteCrop };
                            for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                                for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                    objGridCombined.main_extend[y1][x1][intCurrentlyDrawingTemp] = { 'coord': [tempX, tempY] };
                                }
                            }

                            const spriteSoil = getSprite(objSoilIndex.soil, [0, 0, 0, 0, 0, 0, 0, 0]);
                            spriteSoil.eventMode = 'static';

                            spriteSoil.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                            spriteSoil.zIndex = getZindexbySpriteIndex(objSoilIndex.soil, tempY, spriteSoil);

                            objGridCombined.main_corner[tempY][tempX][objSoilIndex.soil] = { 'sprite': spriteSoil };
                            for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                                for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                    objGridCombined.main_extend[y1][x1][objSoilIndex.soil] = { 'coord': [tempX, tempY] };
                                }
                            }
                            if (intCurrentlyDrawingSoil === objSoilIndex.wetSoil) {
                                const spriteSoilWet = getSprite(objSoilIndex.wetSoil, [0, 0, 0, 0, 0, 0, 0, 0]);
                                spriteSoilWet.eventMode = 'static';

                                spriteSoilWet.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                                spriteSoilWet.zIndex = getZindexbySpriteIndex(objSoilIndex.wetSoil, tempY, spriteSoilWet);

                                objGridCombined.main_corner[tempY][tempX][objSoilIndex.wetSoil] = { 'sprite': spriteSoilWet };
                                for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                                    for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                        objGridCombined.main_extend[y1][x1][objSoilIndex.wetSoil] = { 'coord': [tempX, tempY] };
                                    }
                                }
                            }

                            break;
                    }
                }
            }

            recalculateNeigborSprites(objSection);
            break;
        case 2: //add test soil top left corner
            var intRows = 7;
            var intColumns = 9

            var intStartX = 11;
            var intStartY = 14;

            var intCurrentlyDrawingTemp = objItemKeyDict['snow_peas'][0];

            objSection = {
                x0: intStartX * 2 + 0 * 2,
                x1: intStartX * 2 + (intColumns - 1) * 2,
                y0: intStartY * 2 + 0 * 2,
                y1: intStartY * 2 + (intRows - 1) * 2,
            }

            for (let y = 0; y < intRows; y++) {
                for (let x = 0; x < intColumns; x++) {
                    switch (true) {
                        case (y == 0 && x == 0):
                        case (y == 0 && x == intColumns - 1):
                        case (y == intRows - 1 && x == 0):
                        case (y == intRows - 1 && x == intColumns - 1):
                            break;
                        default:
                            const tempX = intStartX * 2 + x * 2;
                            const tempY = intStartY * 2 + y * 2;

                            const objSectionCell = { x0: tempX, y0: tempY, x1: tempX + 2, y1: tempY + 2 };
                            const spriteCrop = getSprite(intCurrentlyDrawingTemp, [0, 0, 0, 0, 0, 0, 0, 0]);

                            spriteCrop.eventMode = 'static';
                            spriteCrop.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                            spriteCrop.zIndex = getZindexbySpriteIndex(intCurrentlyDrawingTemp, tempY, spriteCrop);

                            clearSection(objSectionCell);
                            objGridCombined.main_corner[tempY][tempX][intCurrentlyDrawingTemp] = { 'sprite': spriteCrop };
                            for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                                for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                    objGridCombined.main_extend[y1][x1][intCurrentlyDrawingTemp] = { 'coord': [tempX, tempY] };
                                }
                            }

                            const spriteSoil = getSprite(objSoilIndex.soil, [0, 0, 0, 0, 0, 0, 0, 0]);
                            spriteSoil.eventMode = 'static';
                            spriteSoil.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                            spriteSoil.zIndex = getZindexbySpriteIndex(objSoilIndex.soil, tempY, spriteSoil);

                            objGridCombined.main_corner[tempY][tempX][objSoilIndex.soil] = { 'sprite': spriteSoil };
                            for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                                for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                    objGridCombined.main_extend[y1][x1][objSoilIndex.soil] = { 'coord': [tempX, tempY] };
                                }
                            }

                            if (intCurrentlyDrawingSoil === objSoilIndex.wetSoil) {
                                const spriteSoilWet = getSprite(objSoilIndex.wetSoil, [0, 0, 0, 0, 0, 0, 0, 0]);
                                objSoilIndex.wetSoil.eventMode = 'static';
                                spriteSoilWet.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                                spriteSoilWet.zIndex = getZindexbySpriteIndex(objSoilIndex.wetSoil, tempY, spriteSoilWet);

                                objGridCombined.main_corner[tempY][tempX][objSoilIndex.wetSoil] = { 'sprite': spriteSoilWet };
                                for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                                    for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                        objGridCombined.main_extend[y1][x1][objSoilIndex.wetSoil] = { 'coord': [tempX, tempY] };
                                    }
                                }
                            }

                            break;
                    }
                }
            }
            recalculateNeigborSprites(objSection);
            break;
        case 3: //add patch of peas and tea

            var intRows = 2;
            var intColumns = 2

            var intStartX = 11;
            var intStartY = 14;

            var intCurrentlyDrawingTemp = objItemKeyDict['snow_peas'][0];

            objSection = {
                x0: intStartX * 2 + 0 * 2,
                x1: intStartX * 2 + (intColumns - 1) * 2,
                y0: intStartY * 2 + 0 * 2,
                y1: intStartY * 2 + (intRows - 1) * 2,
            }

            for (let y = 0; y < intRows; y++) {
                for (let x = 0; x < intColumns; x++) {
                    const tempX = intStartX * 2 + x * 2;
                    const tempY = intStartY * 2 + y * 2;

                    const objSectionCell = { x0: tempX, y0: tempY, x1: tempX + 2, y1: tempY + 2 };
                    const spriteCrop = getSprite(intCurrentlyDrawingTemp, [0, 0, 0, 0, 0, 0, 0, 0]);
                    spriteCrop.eventMode = 'static';
                    spriteCrop.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                    spriteCrop.zIndex = getZindexbySpriteIndex(intCurrentlyDrawingTemp, tempY, spriteCrop);

                    clearSection(objSectionCell);
                    objGridCombined.main_corner[tempY][tempX][intCurrentlyDrawingTemp] = { 'sprite': spriteCrop };
                    for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                        for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                            objGridCombined.main_extend[y1][x1][intCurrentlyDrawingTemp] = { 'coord': [tempX, tempY] };
                        }
                    }

                    const spriteSoil = getSprite(objSoilIndex.soil, [0, 0, 0, 0, 0, 0, 0, 0]);

                    spriteSoil.eventMode = 'static';
                    spriteSoil.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                    spriteSoil.zIndex = getZindexbySpriteIndex(objSoilIndex.soil, tempY, spriteSoil);

                    objGridCombined.main_corner[tempY][tempX][objSoilIndex.soil] = { 'sprite': spriteSoil };
                    for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                        for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                            objGridCombined.main_extend[y1][x1][objSoilIndex.soil] = { 'coord': [tempX, tempY] };
                        }
                    }

                    if (intCurrentlyDrawingSoil === objSoilIndex.wetSoil) {
                        const spriteSoilWet = getSprite(objSoilIndex.wetSoil, [0, 0, 0, 0, 0, 0, 0, 0]);

                        spriteSoilWet.eventMode = 'static';
                        spriteSoilWet.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                        spriteSoilWet.zIndex = getZindexbySpriteIndex(objSoilIndex.wetSoil, tempY, spriteSoilWet);

                        objGridCombined.main_corner[tempY][tempX][objSoilIndex.wetSoil] = { 'sprite': spriteSoilWet };
                        for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                            for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                objGridCombined.main_extend[y1][x1][objSoilIndex.wetSoil] = { 'coord': [tempX, tempY] };
                            }
                        }
                    }
                }
            }

            intStartX = 14;
            objSection.x1 = intStartX * 2 + (intColumns - 1) * 2;

            intCurrentlyDrawingTemp = objItemKeyDict['tea'][0];

            for (let y = 0; y < intRows; y++) {
                for (let x = 0; x < intColumns; x++) {
                    const tempX = intStartX * 2 + x * 2;
                    const tempY = intStartY * 2 + y * 2;

                    const objSectionCell = { x0: tempX, y0: tempY, x1: tempX + 2, y1: tempY + 2 };
                    const spriteCrop = getSprite(intCurrentlyDrawingTemp, [0, 0, 0, 0, 0, 0, 0, 0]);
                    spriteCrop.eventMode = 'static';
                    spriteCrop.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                    spriteCrop.zIndex = getZindexbySpriteIndex(intCurrentlyDrawingTemp, tempY, spriteCrop);

                    clearSection(objSectionCell);
                    objGridCombined.main_corner[tempY][tempX][intCurrentlyDrawingTemp] = { 'sprite': spriteCrop };
                    for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                        for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                            objGridCombined.main_extend[y1][x1][intCurrentlyDrawingTemp] = { 'coord': [tempX, tempY] };
                        }
                    }

                    const spriteSoil = getSprite(objSoilIndex.soil, [0, 0, 0, 0, 0, 0, 0, 0]);
                    spriteSoil.eventMode = 'static';
                    spriteSoil.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                    spriteSoil.zIndex = getZindexbySpriteIndex(objSoilIndex.soil, tempY, spriteSoil);

                    objGridCombined.main_corner[tempY][tempX][objSoilIndex.soil] = { 'sprite': spriteSoil };
                    for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                        for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                            objGridCombined.main_extend[y1][x1][objSoilIndex.soil] = { 'coord': [tempX, tempY] };
                        }
                    }

                    if (intCurrentlyDrawingSoil === objSoilIndex.wetSoil) {
                        const spriteSoilWet = getSprite(objSoilIndex.wetSoil, [0, 0, 0, 0, 0, 0, 0, 0]);
                        spriteSoilWet.eventMode = 'static';
                        spriteSoilWet.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                        spriteSoilWet.zIndex = getZindexbySpriteIndex(objSoilIndex.wetSoil, tempY, spriteSoilWet);

                        objGridCombined.main_corner[tempY][tempX][objSoilIndex.wetSoil] = { 'sprite': spriteSoilWet };
                        for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                            for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                objGridCombined.main_extend[y1][x1][objSoilIndex.wetSoil] = { 'coord': [tempX, tempY] };
                            }
                        }
                    }
                }
            }


            recalculateNeigborSprites(objSection);
            break;
        case 4: //add all crops
            let arrCrops = [...objSpriteCategories.crops];
            arrCrops = arrCrops.reverse();
            let intCropsSqrRoot = Math.round(Math.sqrt(arrCrops.length)) * 2 + 1;

            var intStartX = 11;
            var intStartY = 14;

            objSection = {
                x0: intStartX * 2 + 0 * 2,
                x1: intStartX * 2 + (intCropsSqrRoot - 1) * 2,
                y0: intStartY * 2 + 0 * 2,
                y1: intStartY * 2 + (intCropsSqrRoot - 1) * 2,
            }

            for (let y = 0; y < intCropsSqrRoot; y = y + 2) {
                for (let x = 0; x < intCropsSqrRoot; x = x + 2) {
                    if (arrCrops.length) {
                        let intCurrentlyDrawingTemp = arrCrops.pop();

                        const tempX = intStartX * 2 + x * 2;
                        const tempY = intStartY * 2 + y * 2;

                        const objSectionCell = { x0: tempX, y0: tempY, x1: tempX + 2, y1: tempY + 2 };
                        const spriteCrop = getSprite(intCurrentlyDrawingTemp, [0, 0, 0, 0, 0, 0, 0, 0]);
                        spriteCrop.eventMode = 'static';
                        spriteCrop.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                        spriteCrop.zIndex = getZindexbySpriteIndex(intCurrentlyDrawingTemp, tempY, spriteCrop);
                        spriteCrop.eventMode = 'static';

                        clearSection(objSectionCell);
                        objGridCombined.main_corner[tempY][tempX][intCurrentlyDrawingTemp] = { 'sprite': spriteCrop };
                        for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                            for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                objGridCombined.main_extend[y1][x1][intCurrentlyDrawingTemp] = { 'coord': [tempX, tempY] };
                            }
                        }

                        const spriteSoil = getSprite(objSoilIndex.soil, [0, 0, 0, 0, 0, 0, 0, 0]);
                        spriteSoil.eventMode = 'static';
                        spriteSoil.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                        spriteSoil.zIndex = getZindexbySpriteIndex(objSoilIndex.soil, tempY, spriteSoil);

                        objGridCombined.main_corner[tempY][tempX][objSoilIndex.soil] = { 'sprite': spriteSoil };
                        for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                            for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                objGridCombined.main_extend[y1][x1][objSoilIndex.soil] = { 'coord': [tempX, tempY] };
                            }
                        }

                        if (intCurrentlyDrawingSoil === objSoilIndex.wetSoil) {
                            const spriteSoilWet = getSprite(objSoilIndex.wetSoil, [0, 0, 0, 0, 0, 0, 0, 0]);
                            spriteSoilWet.eventMode = 'static';
                            spriteSoilWet.position.set(tempX * intGridCellSize, tempY * intGridCellSize);
                            spriteSoilWet.zIndex = getZindexbySpriteIndex(objSoilIndex.wetSoil, tempY, spriteSoilWet);

                            objGridCombined.main_corner[tempY][tempX][objSoilIndex.wetSoil] = { 'sprite': spriteSoilWet };
                            for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                                for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                    objGridCombined.main_extend[y1][x1][objSoilIndex.wetSoil] = { 'coord': [tempX, tempY] };
                                }
                            }
                        }
                    }
                }
            }
            recalculateNeigborSprites(objSection);
            break;
    }
}

const hasCommonElement = (arr1, arr2) => arr1.some(v => arr2.indexOf(v) !== -1);
const getCommonElements = (arr1, arr2) => arr1.filter(v => arr2.includes(v));
function convertGridToNeighbours(intItemIndex = null, objSelection = { x0: 0, y0: 0, x1: objGrid.x, y1: objGrid.y }) {
    const startTime = performance.now()

    //clockwise NOT
    const directions = [
        [-1, -1], [0, -1], [1, -1],
        [-1, 0], [1, 0],
        [-1, 1], [0, 1], [1, 1]
    ];
    const bolTwosOnly = (objSpriteCategories.soil.includes(intItemIndex) || objSpriteCategories.crops.includes(intItemIndex) || objSpriteCategories.on_twos_only.includes(intItemIndex)) ? true : false;

    let arrNeighbourGrid = [];
    for (let row = objSelection.y0; row <= objSelection.y1; row++) {
        let arrNeighbourGrid_row = [];

        if (bolTwosOnly && row % 2) {
            //skip this row
            arrNeighbourGrid.push([...Array((objSelection.x1 - objSelection.x0 + 1))].map(e => Array(8).fill(0)));
            continue;
        }
        for (let col = objSelection.x0; col <= objSelection.x1; col++) {

            if (bolTwosOnly && col % 2) {
                //skip this column
                arrNeighbourGrid_row.push(Array(8).fill(0))
                continue;
            }

            let arrNeighbourGrid_current = [];

            directions.forEach(([dx, dy]) => {
                const newRow = row + (dy * 2); //item size instead of 2?
                const newCol = col + (dx * 2);

                const objCurrentItems = objGridCombined.main_corner[newRow]?.[newCol] || {};
                const arrCellItems = Object.keys(objCurrentItems).map(strIndex => parseInt(strIndex));

                // console.log(arrCurrentValues)
                switch (intItemIndex) {
                    case 2:
                        //checking for tilled soil - will use the same sprite regardless of whether there is soil or wet soil nearby
                        arrNeighbourGrid_current.push(hasCommonElement(arrCellItems, [2, 3]) ? 1 : 0)
                        break;
                    case 3:
                        //checking for wet tilled soil - sprite will change only with another wet soil sprite
                        arrNeighbourGrid_current.push(arrCellItems.includes(3) ? 1 : 0)
                        break;
                    case 4:
                        //checking for grass - ground or any type of soil must be nearby
                        arrNeighbourGrid_current.push(hasCommonElement(arrCellItems, [1, 2, 3]) ? 1 : 0)
                        break;
                    default:
                        //checking if same tile is in neighbors
                        arrNeighbourGrid_current.push(arrCellItems.includes(intItemIndex) ? 1 : 0)
                        break;
                }
            });
            arrNeighbourGrid_row.push(arrNeighbourGrid_current)
        }
        arrNeighbourGrid.push(arrNeighbourGrid_row)
    }
    const endTime = performance.now()
    // console.log(`convertGridToNeighbours - ${endTime - startTime} milliseconds`)
    return arrNeighbourGrid;
}

function recalculateNeigborSprites(objSection = { x0: 0, y0: 0, x1: objGrid.x, y1: objGrid.y }) {
    const startTime = performance.now()

    //add 1 big cell (2x2) frame to section
    //all items that change their sprite depending on neighbors are 2x2 big

    objSection = {
        x0: Math.max(objSection.x0 - 2, 0),
        y0: Math.max(objSection.y0 - 2, 0),
        x1: Math.min(objSection.x1 + 2 + 1, objGrid.x),
        y1: Math.min(objSection.y1 + 2 + 1, objGrid.y),
    }

    const arrGrid_Slice2D = slice2D(objGridCombined.main_corner, objSection.x0, objSection.x1, objSection.y0, objSection.y1);
    const arrSeenItems = [...new Set(arrGrid_Slice2D.flat().flat().flatMap(obj => Object.keys(obj)).map(strIndex => parseInt(strIndex)))];

    const arrSeenFences = getCommonElements(arrSeenItems, objSpriteCategories.fences)
    const arrSeenGround = getCommonElements(arrSeenItems, objSpriteCategories.soil)
    const arrSeenCounters = getCommonElements(arrSeenItems, objSpriteCategories.counter)
    let arrNeighborItems = getCommonElements(arrSeenItems, [...arrSeenGround, ...arrSeenFences, ...arrSeenCounters]);
    if (strActiveLocation === 'farm') {
        arrNeighborItems.push(objSoilIndex.grass);
    }

    let objNeighbors = {}

    arrNeighborItems.forEach((intIdx) => {
        objNeighbors[intIdx] = convertGridToNeighbours(intIdx, objSection);
    });

    for (let y = objSection.y0; y < objSection.y1; y++) {
        for (let x = objSection.x0; x < objSection.x1; x++) {
            if (
                strActiveLocation !== 'farm'
                && objSoilIndex.grass in objGridCombined.main_corner[y][x]
            ) {
                const staleGrass = objGridCombined.main_corner[y][x][objSoilIndex.grass].sprite;
                if (staleGrass?.parent) staleGrass.parent.removeChild(staleGrass);
                delete objGridCombined.main_corner[y][x][objSoilIndex.grass];
            }

            let bolHasGrass = false;
            let bolHasSoil = false;
            arrNeighborItems.forEach((intIdx) => {
                if (intIdx in objGridCombined.main_corner[y][x]) {
                    if (intIdx == objSoilIndex.grass) {
                        bolHasGrass = true;
                    }
                    if ([objItemKeyDict['tile_main_exteriors'][0], objItemKeyDict['tile_soil'][0], objItemKeyDict['tile_soil_wet'][0]].includes(intIdx)) {
                        bolHasSoil = true;
                    }

                    const arrNeigbors = objNeighbors[intIdx][y - objSection.y0][x - objSection.x0]
                    const sprite = getSprite(intIdx, arrNeigbors);
                    sprite.eventMode = 'static';
                    sprite.position.set(x * intGridCellSize, y * intGridCellSize);
                    sprite.zIndex = getZindexbySpriteIndex(intIdx, y, sprite, x);

                    //remove previous sprite if exists
                    if (intIdx in objGridCombined.main_corner[y][x] && 'sprite' in objGridCombined.main_corner[y][x][intIdx]) {
                        const spritePrev = objGridCombined.main_corner[y][x][intIdx].sprite;
                        if (spritePrev.parent !== null) {
                            spritePrev.parent.removeChild(spritePrev);
                        }
                    }
                    const objPrevEntry = objGridCombined.main_corner[y][x][intIdx];
                    objGridCombined.main_corner[y][x][intIdx] = { 'sprite': sprite, 'neigbors': arrNeigbors };
                    if (objPrevEntry?.direction) {
                        objGridCombined.main_corner[y][x][intIdx].direction = objPrevEntry.direction;
                    }
                    if (objPrevEntry?.color) {
                        objGridCombined.main_corner[y][x][intIdx].color = objPrevEntry.color;
                    }
                }
            });

            //outer layer might need grass
            if (strActiveLocation === 'farm' && !bolHasGrass && !bolHasSoil) {
                const arrNeigbors = objNeighbors[objSoilIndex.grass][y - objSection.y0][x - objSection.x0]
                if (arrNeigbors.includes(1)) {
                    const sprite = getSprite(objSoilIndex.grass, arrNeigbors);
                    sprite.eventMode = 'static';
                    sprite.position.set(x * intGridCellSize, y * intGridCellSize);
                    sprite.zIndex = getZindexbySpriteIndex(objSoilIndex.grass, y, sprite);

                    //remove previous sprite if exists
                    if (objSoilIndex.grass in objGridCombined.main_corner[y][x] && 'sprite' in objGridCombined.main_corner[y][x][objSoilIndex.grass]) {
                        const spritePrev = objGridCombined.main_corner[y][x][objSoilIndex.grass].sprite;
                        if (spritePrev.parent !== null) {
                            spritePrev.parent.removeChild(spritePrev);
                        }
                    }
                    objGridCombined.main_corner[y][x][objSoilIndex.grass] = { 'sprite': sprite, 'neigbors': arrNeigbors };
                }
            }

            if (bolHasGrass && bolHasSoil) {
                if (objSoilIndex.grass in objGridCombined.main_corner[y][x] && 'sprite' in objGridCombined.main_corner[y][x][objSoilIndex.grass]) {
                    const spriteGrass = objGridCombined.main_corner[y][x][objSoilIndex.grass].sprite;
                    if (spriteGrass.parent !== null) {
                        spriteGrass.parent.removeChild(spriteGrass);
                    }
                }
                delete objGridCombined.main_corner[y][x][objSoilIndex.grass];
            }
        }
    }

    const endTime = performance.now()
    // console.log(`recalculateNeigborSprites - ${endTime - startTime} milliseconds`)
    return objSection;
}


function getMultiplierFitScreen() {
    const intContainerWidth = document.querySelector('#canvas_wrapper').offsetWidth;
    const intContainerHeight = document.querySelector('#canvas_wrapper').offsetHeight;
    return Math.min(intContainerWidth / objCanvasDefault.width, intContainerHeight / objCanvasDefault.height);
}
function getMultiplierCoverScreen() {
    const intContainerWidth = document.querySelector('#canvas_wrapper').offsetWidth;
    const intContainerHeight = document.querySelector('#canvas_wrapper').offsetHeight;
    return Math.max(intContainerWidth / objCanvasDefault.width, intContainerHeight / objCanvasDefault.height);
}

function resize() {
    verifyZoomParameters();
    resizeContainers();
}

function resizeContainers() {
    objContainer_Wrapper.scale = intMultiplierCanvas;
    objContainer_Wrapper.position = new PIXI.Point(objMistriaDataPlanner.offsetCanvas.x * intMultiplierCanvas, objMistriaDataPlanner.offsetCanvas.y * intMultiplierCanvas);
}

function buildGrid(bolDashed = false) {
    function drawLine(x1, y1, x2, y2) {
        if (!bolDashed) {
            graphics.moveTo(x1, y1).lineTo(x2, y2);
            return;
        }

        const dash = 1;
        const gap = 2;

        const dx = x2 - x1;
        const dy = y2 - y1;
        const length = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const step = dash + gap;

        for (let dist = 0; dist < length; dist += step) {
            const startX = x1 + Math.cos(angle) * dist;
            const startY = y1 + Math.sin(angle) * dist;

            const endDist = Math.min(dist + dash, length);
            const endX = x1 + Math.cos(angle) * endDist;
            const endY = y1 + Math.sin(angle) * endDist;

            graphics.moveTo(startX, startY);
            graphics.lineTo(endX, endY);
        }
    }

    const graphics = new PIXI.Graphics();
    const intVertical = objGrid.x / 2 + (bolDashed ? 1 : 0);
    const intHorizontal = objGrid.y / 2 + (bolDashed ? 1 : 0);
    const intCellSize = intGridCellSize * 2;

    // Vertical lines
    for (let i = 0; i < intVertical; i++) {
        const x = i * intCellSize;
        drawLine(x, 0, x, intHorizontal * intCellSize);
    }

    drawLine(
        intVertical * intCellSize,
        0,
        intVertical * intCellSize,
        intHorizontal * intCellSize
    );

    // Horizontal lines
    for (let i = 0; i < intHorizontal; i++) {
        const y = i * intCellSize;
        drawLine(0, y, intVertical * intCellSize, y);
    }

    drawLine(
        0,
        intHorizontal * intCellSize,
        intVertical * intCellSize,
        intHorizontal * intCellSize
    );

    return graphics;
}

function drawGrid() {
    if (objContainers.grid === null) {
        objContainers.grid = new PIXI.Container();
        objContainer_Wrapper.addChild(objContainers.grid);
        objContainers.grid.zIndex = objZindex_Containers.grid;
    }

    if (objGraphics_Grid === null && objMistriaDataPlanner.options.has('mode_grid')) {
        objGraphics_Grid = buildGrid().stroke({ color: 0x808080, alpha: 0.8, pixelLine: true });
        objGraphics_subGrid = buildGrid(true).stroke({ color: 0x808080, alpha: 0.5, pixelLine: true });
        objGraphics_subGrid.position.set(-intGridCellSize, -intGridCellSize);
        objContainers.grid.addChild(objGraphics_Grid);
        objContainers.grid.addChild(objGraphics_subGrid);
    }

    if (objGraphics_Grid !== null && !objMistriaDataPlanner.options.has('mode_grid')) {
        objContainers.grid.removeChild(objGraphics_Grid);
        objContainers.grid.removeChild(objGraphics_subGrid);
        objGraphics_Grid.destroy();
        objGraphics_Grid = null;
    }
}

function drawCollision(bolUseDiggableGrid = true) {
    if (objMistriaDataPlanner.options.has('mode_collision')) {

        //create if does not exist
        if (objContainers.collision === null) {
            objContainers.collision = new PIXI.Container();

            let intCellSize = intGridCellSize;
            if (bolUseDiggableGrid) {

                for (var y = 0; y < arrGrid_Diggable.length; y++) {
                    for (var x = 0; x < arrGrid_Diggable[y].length; x++) {
                        if (!arrGrid_Diggable[y][x]) {
                            let elemCollisionChild = new PIXI.Graphics();
                            elemCollisionChild.rect(x * intCellSize, y * intCellSize, intCellSize, intCellSize);

                            switch (arrGrid_Diggable[y][x]) {
                                // case 2:
                                //     elemCollisionChild.fill(`rgba(255, 165,0,0.3)`);
                                //     break;
                                // case 4:
                                //     elemCollisionChild.fill(`rgba(0,0,255,0.3)`);
                                //     break;
                                // case 6:
                                //     elemCollisionChild.fill(`rgba(168, 0, 255, 0.3)`);
                                //     break;
                                default:
                                    elemCollisionChild.fill(`rgba(255,0,0,0.3)`);
                            }
                            objContainers.collision.addChild(elemCollisionChild);
                        }
                    }
                }
            } else {
                arrCollisionUpgradeGrid.forEach((objCoord) => {
                    arrGrid_Collision[objCoord.y][objCoord.x] = objMistriaDataPlanner.house_upgrade ? 1 : 0;
                });

                for (var y = 0; y < arrGrid_Collision.length; y++) {
                    for (var x = 0; x < arrGrid_Collision[y].length; x++) {
                        if (arrGrid_Collision[y][x]) {
                            let elemCollisionChild = new PIXI.Graphics();
                            elemCollisionChild.rect(x * intCellSize, y * intCellSize, intCellSize, intCellSize);

                            switch (arrGrid_Collision[y][x]) {
                                // case 2:
                                //     elemCollisionChild.fill(`rgba(255, 165,0,0.3)`);
                                //     break;
                                // case 4:
                                //     elemCollisionChild.fill(`rgba(0,0,255,0.3)`);
                                //     break;
                                // case 6:
                                //     elemCollisionChild.fill(`rgba(168, 0, 255, 0.3)`);
                                //     break;
                                default:
                                    elemCollisionChild.fill(`rgba(255,0,0,0.3)`);
                            }
                            objContainers.collision.addChild(elemCollisionChild);
                        }
                    }
                }
            }
        }

        objContainer_Wrapper.addChild(objContainers.collision);
        objContainers.collision.zIndex = objZindex_Containers.grid;
        resizeContainers();
    } else {
        //remove if exists
        if (objContainers.collision !== null) {
            objContainer_Wrapper.removeChild(objContainers.collision);
            //do not destroy - can be used again
        }
    }
}

function getZindexbySpriteIndex(intItemIndex, y = 0, sprite = null, x = null) {
    const meta = sprite?.meta || {};

    if (objSpriteCategories.soil.includes(intItemIndex)) return 0;
    if (objSpriteCategories.rug.includes(intItemIndex) || meta.rug) return 10;
    if (meta.depth_to_floor) return 11;

    if (
        strActiveLocation === 'farm'
        && x !== null
        && arrDefaultElements.includes(`${x},${y}`)
    ) {
        return 100;
    }
    const offsetY = Number(meta.offset?.[1] || 0);
    const depthOffset = Number(meta.depth_offset || 0);
    return 1000 + y * intGridCellSize + offsetY + depthOffset;
}

function getFarmTilesetFrameName(tilesetName) {
    const season = objMistriaDataPlanner.season === 'fall'
        ? 'autumn'
        : objMistriaDataPlanner.season;
    if (tilesetName.includes('water')) return 'spr_main_exteriors_water_spring';
    if (tilesetName.includes('grassautotile')) return `spr_farm_ground_grass_${season}`;
    if (tilesetName.includes('soil_wet')) return `spr_farm_ground_soil_${season}_watered`;
    if (tilesetName.includes('soil')) return `spr_farm_ground_soil_${season}_plow`;
    if (tilesetName.includes('shadows')) return 'spr_main_exteriors_shadow_spring';
    if (tilesetName.includes('main_exteriors')) return `spr_main_exteriors_${season}`;
    return null;
}

function getFarmTileDrawPosition(x, y, tileset, mapTileSize) {
    return {
        x: x * mapTileSize + tileset.offsetX,
        y: y * mapTileSize + tileset.offsetY + mapTileSize - tileset.tileHeight,
    };
}

function getFarmTileSourceRect(tileset, tileId, atlasFrame) {
    if (!tileset || !atlasFrame || tileId <= 0 || !tileset.tileWidth || !tileset.tileHeight) return null;
    const packedColumns = Math.floor(atlasFrame.w / tileset.tileWidth);
    const packedRows = Math.floor(atlasFrame.h / tileset.tileHeight);
    if (!packedColumns || !packedRows) return null;
    let sourceColumns = tileset.imageColumns || tileset.columns || packedColumns;
    if (tileset.name?.includes('water') && sourceColumns <= packedColumns) {
        sourceColumns = packedColumns * 16;
    }
    sourceColumns = Math.max(sourceColumns, packedColumns);
    let col = tileId % sourceColumns;
    let row = Math.floor(tileId / sourceColumns);
    if (sourceColumns > packedColumns) col = col % packedColumns;
    if (col < 0 || row < 0 || col >= packedColumns || row >= packedRows) return null;
    return {
        x: atlasFrame.x + col * tileset.tileWidth,
        y: atlasFrame.y + row * tileset.tileHeight,
        w: tileset.tileWidth,
        h: tileset.tileHeight,
    };
}

function drawFarmCanvasTile(context, image, source, destination, flags) {
    const horizontal = Boolean(flags & 0x80000000);
    const vertical = Boolean(flags & 0x40000000);
    const diagonal = Boolean(flags & 0x20000000);
    context.save();
    context.translate(destination.x + destination.w / 2, destination.y + destination.h / 2);
    if (diagonal) context.transform(0, 1, 1, 0, 0, 0);
    context.scale(horizontal ? -1 : 1, vertical ? -1 : 1);
    context.drawImage(
        image,
        source.x,
        source.y,
        source.w,
        source.h,
        -destination.w / 2,
        -destination.h / 2,
        destination.w,
        destination.h
    );
    context.restore();
}

async function loadFarmExteriorAtlas() {
    if (objFarmExteriorAtlas) return objFarmExteriorAtlas;
    const [metadata, image] = await Promise.all([
        fetch('../sprites/sheet_exterior.json?v=2').then(response => response.json()),
        new Promise((resolve, reject) => {
            const source = new Image();
            source.onload = () => resolve(source);
            source.onerror = reject;
            source.src = '../sprites/sheet_exterior.png?v=5';
        }),
    ]);
    const texture = PIXI.Texture.from(image);
    texture.source.scaleMode = 'nearest';
    objFarmExteriorAtlas = { metadata, image, source: texture.source, textures: new Map() };
    return objFarmExteriorAtlas;
}

function getFarmTileTexture(atlas, tileset, tileId) {
    const frameName = getFarmTilesetFrameName(tileset.name);
    const cacheKey = `${frameName}:${tileId}`;
    if (!atlas.textures.has(cacheKey)) {
        const atlasFrame = atlas.metadata.frames[frameName]?.frame;
        const source = getFarmTileSourceRect(tileset, tileId, atlasFrame);
        if (!source) return null;
        atlas.textures.set(cacheKey, new PIXI.Texture({
            source: atlas.source,
            frame: new PIXI.Rectangle(source.x, source.y, source.w, source.h),
        }));
    }
    return atlas.textures.get(cacheKey);
}

const FARMHOUSE_DESIGNS = {
    stone_cottage: 'Stone Cottage',
    adobe_one: 'Adobe Home 1',
    adobe_two: 'Adobe Home 2',
    adobe_three: 'Adobe Home 3',
    leafy_cottage_one: 'Leafy Cottage 1',
    leafy_cottage_two: 'Leafy Cottage 2',
    leafy_cottage_three: 'Leafy Cottage 3',
    timbered_one: 'Timbered Home 1',
    timbered_two: 'Timbered Home 2',
    timbered_three: 'Timbered Home 3',
    victorian_one: 'Victorian Home 1',
    victorian_two: 'Victorian Home 2',
    victorian_three: 'Victorian Home 3',
};

function getSelectedFarmhouseDesign() {
    const design = objMistriaDataPlanner.farmhouse_design;
    return FARMHOUSE_DESIGNS[design] ? design : 'stone_cottage';
}

const FARMHOUSE_DESIGN_UPGRADE = 4;

function isFarmhouseDesignUpgrade(upgrade = objMistriaDataPlanner.house_upgrade) {
    return Number(upgrade) === FARMHOUSE_DESIGN_UPGRADE;
}

function syncFarmhouseDesignPicker() {
    $('#page').toggleClass('house-upgrade-max', isFarmhouseDesignUpgrade());
}

function isFarmhouseBuildingSprite(sprite) {
    return /^spr_farm_playerhouse_[1-5]_(spring|winter|autumn|fall)$/.test(sprite || '');
}

function isFarmhouseDetailSprite(sprite) {
    return /playerhouse_.*(?:door|flowers)|player_home_insert|exterior_lighting_player_home/.test(sprite || '');
}

function isFarmhouseDoorSprite(sprite) {
    return /playerhouse_.*door/.test(sprite || '');
}

function shouldDrawFarmAsset(asset, upgrade) {
    const design = getSelectedFarmhouseDesign();
    const upgradeLevel = Number(upgrade);
    if (asset.design) {
        return isFarmhouseDesignUpgrade(upgradeLevel) && asset.design === design;
    }
    const isHousePiece = isFarmhouseBuildingSprite(asset.sprite) || isFarmhouseDetailSprite(asset.sprite);
    if (isHousePiece && isFarmhouseDesignUpgrade(upgradeLevel) && design !== 'stone_cottage') {
        return false;
    }
    if (isFarmhouseDoorSprite(asset.sprite)) {
        return true;
    }
    if (isHousePiece) {
        return Number(asset.upgrade || 0) === upgradeLevel;
    }
    return !asset.upgrade || asset.upgrade === upgrade;
}

async function loadFarmScenerySpriteTextures() {
    if (bolFarmScenerySpritesLoaded || !sprites) return;
    const response = await fetch('../sprites/farmhouse/index.json?v=1');
    if (!response.ok) {
        bolFarmScenerySpritesLoaded = true;
        return;
    }
    const names = await response.json();
    await Promise.all(names.map(async (name) => {
        if (sprites.textures[name]) return;
        try {
            const texture = await PIXI.Assets.load(`../sprites/farmhouse/${name}.png?v=1`);
            texture.source.scaleMode = 'nearest';
            sprites.textures[name] = texture;
        } catch (error) {
            console.warn('Farm scenery sprite failed to load', name, error);
        }
    }));
    bolFarmScenerySpritesLoaded = true;
}

function placeFarmAssetSprite(asset, sprite) {
    const width = Math.abs(asset.width);
    const frame = sprite.texture.frame;
    if (
        frame
        && width > 0
        && frame.width > width
        && frame.width % width === 0
        && frame.height === asset.height
    ) {
        sprite.texture = new PIXI.Texture({
            source: sprite.texture.source,
            frame: new PIXI.Rectangle(frame.x, frame.y, width, asset.height),
        });
    }
    sprite.position.set(asset.flipX ? asset.x - width : asset.x, asset.y - asset.height);
    sprite.width = width;
    sprite.height = asset.height;
    if (asset.flipX) {
        sprite.scale.x *= -1;
        sprite.x += width;
    }
    sprite.zIndex = asset.floor
        ? 11
        : 1000 + asset.y - (asset.depthOffset || 0) + (/player_home_insert|exterior_lighting/.test(asset.sprite) ? 40 : 0);
    sprite.isGeneratedFarmScenery = true;
    objContainers.ee.addChild(sprite);
}

function clearFarmGeneratedScenery() {
    if (objContainers.ee) {
        [...objContainers.ee.children]
            .filter(child => child.isGeneratedFarmScenery)
            .forEach(child => {
                objContainers.ee.removeChild(child);
                child.destroy();
            });
    }
}

async function drawFarmGeneratedScenery() {
    objFarmSceneryManifest ||= await fetch('../json/farm_scenery.json?v=1').then(response => response.json());
    await loadFarmScenerySpriteTextures();
    const manifest = objFarmSceneryManifest;
    const atlas = await loadFarmExteriorAtlas();
    const upgrade = Number(objMistriaDataPlanner.house_upgrade || 0);
    const canvas = document.createElement('canvas');
    canvas.width = manifest.width * manifest.tileSize;
    canvas.height = manifest.height * manifest.tileSize;
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;

    drawFarmManifestLayers(context, atlas, manifest, manifest.fixedLayers, upgrade);

    const backgroundTexture = PIXI.Texture.from(canvas);
    backgroundTexture.source.scaleMode = 'nearest';
    objSprite_Background = new PIXI.Sprite(backgroundTexture);
    objContainers.background.addChild(objSprite_Background);

    if (objContainers.ee === null) {
        objContainers.ee = new PIXI.Container();
        objContainers.ee.sortableChildren = true;
        objContainers.ee.zIndex = objZindex_Containers.ee;
        objContainer_Wrapper.addChild(objContainers.ee);
    }
    clearFarmGeneratedScenery();
    addFarmGeneratedSprites(manifest, atlas, upgrade);
}

function addFarmGeneratedSprites(manifest, atlas, upgrade) {
    if (objContainers.ee === null) return;
    manifest.foregroundTiles
        .filter(layer => !layer.upgrade || upgrade >= layer.upgrade)
        .forEach(layer => layer.tiles.forEach(([x, y, tileId, tilesetId, flags]) => {
            const tileset = manifest.tilesets[tilesetId];
            if (!tileset) return;
            const texture = getFarmTileTexture(atlas, tileset, tileId);
            if (!texture) return;
            const sprite = new PIXI.Sprite(texture);
            const position = getFarmTileDrawPosition(x, y, tileset, manifest.tileSize);
            sprite.position.set(position.x, position.y);
            sprite.scale.set(flags & 0x80000000 ? -1 : 1, flags & 0x40000000 ? -1 : 1);
            if (sprite.scale.x < 0) sprite.x += tileset.tileWidth;
            if (sprite.scale.y < 0) sprite.y += tileset.tileHeight;
            const level1Boost = 2 * manifest.height * manifest.tileSize;
            sprite.zIndex = 1000 + sprite.y + tileset.tileHeight + level1Boost;
            sprite.isGeneratedFarmScenery = true;
            objContainers.ee.addChild(sprite);
        }));

    const season = objMistriaDataPlanner.season === 'fall' ? 'autumn' : objMistriaDataPlanner.season;
    for (const asset of manifest.assets.filter(asset => shouldDrawFarmAsset(asset, upgrade))) {
        const sprite = sprites.getRaw(asset.sprite, season);
        if (!sprite) continue;
        placeFarmAssetSprite(asset, sprite);
    }
    addDragonStatueSprites(season);
}

let intFarmSceneryRestore = 0;
async function restoreFarmGeneratedSprites() {
    if (strActiveLocation !== 'farm' || !sprites) return;
    const token = ++intFarmSceneryRestore;
    objFarmSceneryManifest ||= await fetch('../json/farm_scenery.json?v=1').then(response => response.json());
    await loadFarmScenerySpriteTextures();
    const atlas = await loadFarmExteriorAtlas();
    if (token !== intFarmSceneryRestore || objContainers.ee === null) return;
    clearFarmGeneratedScenery();
    addFarmGeneratedSprites(objFarmSceneryManifest, atlas, Number(objMistriaDataPlanner.house_upgrade || 0));
}

function dragonStatueSpriteName() {
    return objMistriaDataPlanner.options.has('mode_repaired_statue')
        ? 'spr_farm_dragonstatue_restored_spring'
        : 'spr_farm_dragonstatue_broken_spring';
}

function addDragonStatueSprites(season) {
    const asset = {
        x: 1148,
        y: 188,
        width: 56,
        height: 72,
        flipX: false,
        floor: false,
    };
    const shadow = sprites.getRaw('spr_farm_dragonstatue_shadow', season);
    if (shadow) placeFarmAssetSprite({ ...asset, depthOffset: 2 }, shadow);
    const statue = sprites.getRaw(dragonStatueSpriteName(), season);
    if (statue) placeFarmAssetSprite(asset, statue);
}

function drawFarmManifestLayers(context, atlas, manifest, layers, upgrade) {
    layers
        .filter(layer => !layer.upgrade || upgrade >= layer.upgrade)
        .forEach(layer => layer.tiles.forEach(([x, y, tileId, tilesetId, flags]) => {
            const tileset = manifest.tilesets[tilesetId];
            const frameName = getFarmTilesetFrameName(tileset?.name);
            const frame = atlas.metadata.frames[frameName]?.frame;
            const source = getFarmTileSourceRect(tileset, tileId, frame);
            if (!source) return;
            const destination = getFarmTileDrawPosition(x, y, tileset, manifest.tileSize);
            drawFarmCanvasTile(
                context,
                atlas.image,
                source,
                {
                    x: destination.x,
                    y: destination.y,
                    w: tileset.tileWidth,
                    h: tileset.tileHeight,
                },
                flags
            );
        }));
}

function plannerMinimapImage() {
    if (strActiveLocation === 'farm') {
        const season = objMistriaDataPlanner.season === 'autumn' ? 'fall' : objMistriaDataPlanner.season;
        return `../images/rooms/rm_farm_${season}_0.png`;
    }
    if (isHouseOverview()) return '../images/rooms/rooms.png';
    return '';
}

function updatePlannerMinimap() {
    const image = plannerMinimapImage();
    const room = isHouseOverview() ? objRoomPlanner?.rooms?.[HOUSE_OVERVIEW_ID] : null;
    const hasPadding = room?.contentWidth && (room.contentWidth !== room.width || room.contentHeight !== room.height);
    $('#minimap').css({
        'background-image': image ? `url("${image}")` : 'none',
        'background-color': hasPadding ? '#171717' : 'transparent',
        'background-size': hasPadding
            ? `${room.contentWidth / room.width * 100}% ${room.contentHeight / room.height * 100}%`
            : '100% 100%',
        'background-position': 'left top',
    });
}

async function addBackground() {
    if (objContainers.background === null) {
        objContainers.background = new PIXI.Container();
        objContainer_Wrapper.addChild(objContainers.background);
        objContainers.background.zIndex = objZindex_Containers.background;
    }

    if (objContainers.background.children.length) {
        objContainers.background.removeChildAt(0);
    }

    if (strActiveLocation === 'farm') {
        try {
            await drawFarmGeneratedScenery();
        } catch (error) {
            const fallback = new PIXI.Graphics();
            fallback.rect(0, 0, objCanvasDefault.width, objCanvasDefault.height);
            fallback.fill(0x557f45);
            objContainers.background.addChild(fallback);
            console.warn('Generated farm scenery unavailable', error);
        }
    } else {
        const roomBackground = new PIXI.Graphics();
        roomBackground.rect(0, 0, objCanvasDefault.width, objCanvasDefault.height);
        roomBackground.fill(0x171717);
        objContainers.background.addChild(roomBackground);
    }

    await drawRoomSurfaces();
    updatePlannerMinimap();
}

async function loadRoomSurfaceSource(url) {
    if (!mapRoomSurfaceSources.has(url)) {
        mapRoomSurfaceSources.set(url, (async () => {
            const image = new Image();
            image.src = url;
            await image.decode();

            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d', { willReadFrequently: true });
            context.drawImage(image, 0, 0);

            const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
            for (let i = 0; i < pixels.data.length; i += 4) {
                const red = pixels.data[i];
                const green = pixels.data[i + 1];
                const blue = pixels.data[i + 2];
                const isMagenta = red === 255 && green === 0 && blue === 255;
                const isCyan = red === 0 && green === 255 && blue === 255;
                if (isMagenta || isCyan) pixels.data[i + 3] = 0;
            }
            context.putImageData(pixels, 0, 0);

            const texture = PIXI.Texture.from(canvas);
            texture.source.scaleMode = 'nearest';
            return texture.source;
        })());
    }
    return mapRoomSurfaceSources.get(url);
}

const mapSurfaceAtlases = new Map();

async function loadSurfaceAtlas(surface) {
    const source = await loadRoomSurfaceSource(surface.source);
    if (!mapSurfaceAtlases.has(surface.source)) {
        mapSurfaceAtlases.set(surface.source, {
            source,
            columns: surface.columns,
            tileWidth: surface.tileWidth,
            tileHeight: surface.tileHeight,
            textures: new Map(),
        });
    }
    return mapSurfaceAtlases.get(surface.source);
}

function getSurfaceTileTexture(atlas, tileId) {
    if (!atlas.textures.has(tileId)) {
        const frameX = (tileId % atlas.columns) * atlas.tileWidth;
        const frameY = Math.floor(tileId / atlas.columns) * atlas.tileHeight;
        atlas.textures.set(tileId, new PIXI.Texture({
            source: atlas.source,
            frame: new PIXI.Rectangle(frameX, frameY, atlas.tileWidth, atlas.tileHeight),
        }));
    }
    return atlas.textures.get(tileId);
}

async function buildRoomSurfaceContainer(room, originX, originY, flooring, wallpaper) {
    const floor = objRoomPlanner.surfaces.flooring[flooring]
        || Object.values(objRoomPlanner.surfaces.flooring)[0];
    const wall = objRoomPlanner.surfaces.wallpaper[wallpaper]
        || Object.values(objRoomPlanner.surfaces.wallpaper)[0];
    const floorAtlas = await loadSurfaceAtlas(floor);
    const wallAtlas = await loadSurfaceAtlas(wall);
    const blackAtlas = room.blackTiles?.length ? await loadSurfaceAtlas(objRoomPlanner.blackSurface) : null;

    const container = new PIXI.Container();
    const addTiles = (tiles, atlas) => {
        offsetRoomCells(tiles, originX, originY).forEach(([x, y, tileId]) => {
            const sprite = new PIXI.Sprite(getSurfaceTileTexture(atlas, tileId));
            sprite.position.set(x * intGridCellSize, y * intGridCellSize);
            container.addChild(sprite);
        });
    };
    addTiles(room.floorTiles, floorAtlas);
    addTiles(room.wallPlacementTiles, wallAtlas);
    if (blackAtlas) addTiles(room.blackTiles, blackAtlas);
    addTiles(room.borderTiles, wallAtlas);
    return container;
}

function clearSurfacePreview() {
    intSurfacePreviewToken++;
    strSurfacePreviewKey = '';
    if (!objSurfacePreview) return;
    const original = mapRoomSurfaceContainers.get(objSurfacePreview.roomId);
    if (original && !original.destroyed) original.visible = true;
    if (!objSurfacePreview.container.destroyed) objSurfacePreview.container.destroy({ children: true });
    objSurfacePreview = null;
}

async function previewSurfaceAt(objCellCoord) {
    const room = objSurfaceBrush ? getSurfaceRoomAt(objCellCoord.x, objCellCoord.y) : null;
    $('#canvas_wrapper').css('cursor', room ? 'pointer' : '');
    const strKey = room ? `${room.id}|${objSurfaceBrush.kind}|${objSurfaceBrush.value}` : '';
    if (strKey === strSurfacePreviewKey) return;
    clearSurfacePreview();
    strSurfacePreviewKey = strKey;
    if (!room) return;

    const { kind, value } = objSurfaceBrush;

    if (objMistriaDataPlanner.locations[room.id]?.[kind] === value) return;
    const state = { ...(objMistriaDataPlanner.locations[room.id] || {}), [kind]: value };
    const intToken = intSurfacePreviewToken;
    const container = await buildRoomSurfaceContainer(objRoomPlanner.rooms[room.id], room.x, room.y, state.flooring, state.wallpaper);
    const original = mapRoomSurfaceContainers.get(room.id);
    if (intToken !== intSurfacePreviewToken || !original || original.destroyed) {
        container.destroy({ children: true });
        return;
    }
    objContainers.surfaces.addChildAt(container, objContainers.surfaces.getChildIndex(original) + 1);
    original.visible = false;
    objSurfacePreview = { roomId: room.id, container };
}

async function redrawRoomSurface(room) {
    const intToken = intSurfaceDrawToken;
    const { flooring, wallpaper } = objMistriaDataPlanner.locations[room.id] || {};
    const container = await buildRoomSurfaceContainer(objRoomPlanner.rooms[room.id], room.x, room.y, flooring, wallpaper);
    const original = mapRoomSurfaceContainers.get(room.id);
    const current = objMistriaDataPlanner.locations[room.id] || {};
    if (intToken !== intSurfaceDrawToken || !original || original.destroyed
        || current.flooring !== flooring || current.wallpaper !== wallpaper) {
        container.destroy({ children: true });
        return;
    }
    objContainers.surfaces.addChildAt(container, objContainers.surfaces.getChildIndex(original));
    original.destroy({ children: true });
    mapRoomSurfaceContainers.set(room.id, container);
}

function applySurfaceAt(objCellCoord) {
    const room = objSurfaceBrush ? getSurfaceRoomAt(objCellCoord.x, objCellCoord.y) : null;
    if (!room) return;
    const { kind, value } = objSurfaceBrush;
    objMistriaDataPlanner.locations ??= {};
    objMistriaDataPlanner.locations[room.id] ??= {};
    if (objMistriaDataPlanner.locations[room.id][kind] === value) return;
    objMistriaDataPlanner.locations[room.id][kind] = value;

    const original = mapRoomSurfaceContainers.get(room.id);
    if (objSurfacePreview?.roomId === room.id && original && strSurfacePreviewKey === `${room.id}|${kind}|${value}`) {
        original.destroy({ children: true });
        mapRoomSurfaceContainers.set(room.id, objSurfacePreview.container);
        objSurfacePreview = null;
    } else {
        clearSurfacePreview();
        redrawRoomSurface(room);
    }
    saveDataPlanner(true);
}

function setSurfaceBrush(kind, value) {
    if (!objRoomPlanner.surfaces[kind]?.[value] || !getSurfaceRooms().length) return;
    updateCursorMode('surface_mode');
    objSurfaceBrush = { kind, value };
    $(`#tab_dropdown_${kind} .dropdown-item[data-value="${value}"]`).addClass('selected');
    $(`#tab_dropdown_${kind} > .tab`).addClass('active');
    $('#surface_cursor_icon').attr('src', `../images/items/${value}.png`);
    syncSurfaceCursorIcon();
}

function clearSurfaceBrush() {
    objSurfaceBrush = null;
    clearSurfacePreview();
    $('.surface_tab .dropdown-item').removeClass('selected');
    syncSurfaceCursorIcon();
}

function syncSurfaceCursorIcon() {
    const $icon = $('#surface_cursor_icon');
    if (!objSurfaceBrush || !objPagePointer) {
        $icon.hide();
        return;
    }
    const { x, y } = objPagePointer;
    const bolOnCanvas = !!objPIXIapp?.canvas && document.elementFromPoint(x, y) === objPIXIapp.canvas;
    const objCell = bolOnCanvas ? getClickedCell({ clientX: x, clientY: y }) : null;
    if (!objCell || getSurfaceRoomAt(objCell.x, objCell.y)) {
        $icon.hide();
        return;
    }
    $icon.css({ left: x + 12, top: y + 14 }).show();
}

async function drawRoomSurfaces() {
    const intToken = ++intSurfaceDrawToken;
    intSurfacePreviewToken++;
    strSurfacePreviewKey = '';
    objSurfacePreview = null;
    mapRoomSurfaceContainers = new Map();

    if (objContainers.surfaces !== null) {
        objContainer_Wrapper.removeChild(objContainers.surfaces);
        objContainers.surfaces.destroy({ children: true });
    }
    if (objContainers.floorLabels !== null) {
        objContainer_Wrapper.removeChild(objContainers.floorLabels);
        objContainers.floorLabels.destroy({ children: true });
        objContainers.floorLabels = null;
    }
    objContainers.surfaces = new PIXI.Container();
    objContainers.surfaces.zIndex = objZindex_Containers.surfaces;
    objContainer_Wrapper.addChild(objContainers.surfaces);

    const config = getLocationConfig();
    if (strActiveLocation === 'farm' || !config) return;

    objMistriaDataPlanner.locations ??= {};
    if (!isHouseOverview()) {
        objMistriaDataPlanner.locations[strActiveLocation] ??= {
            offsetCanvas: { x: 0, y: 0 },
            multiplier: objMistriaDataPlanner.multiplier,
        };
    }

    if (config.surfaces) {
        for (const { id, x: originX, y: originY } of getSurfaceRooms()) {
            const locationState = objMistriaDataPlanner.locations[id] || {};
            const container = await buildRoomSurfaceContainer(
                objRoomPlanner.rooms[id], originX, originY, locationState.flooring, locationState.wallpaper,
            );
            if (intToken !== intSurfaceDrawToken) {
                container.destroy({ children: true });
                return;
            }
            objContainers.surfaces.addChild(container);
            mapRoomSurfaceContainers.set(id, container);
        }
        if (isHouseOverview()) await drawOverviewFloorLabels(intToken);
        return;
    }

    const locationState = objMistriaDataPlanner.locations[strActiveLocation];
    const greenhouse = objRoomPlanner.greenhouseStyles[locationState.greenhouseStyle || 'white'];
    const greenhouseAtlas = await loadSurfaceAtlas(greenhouse);
    const blackAtlas = config.blackTiles?.length ? await loadSurfaceAtlas(objRoomPlanner.blackSurface) : null;
    if (intToken !== intSurfaceDrawToken) return;

    const addTiles = (tiles, atlas) => {
        tiles.forEach(([x, y, tileId]) => {
            const sprite = new PIXI.Sprite(getSurfaceTileTexture(atlas, tileId));
            sprite.position.set(x * intGridCellSize, y * intGridCellSize);
            objContainers.surfaces.addChild(sprite);
        });
    };
    addTiles(config.floorTiles || [], greenhouseAtlas);
    addTiles(config.wallPlacementTiles || [], greenhouseAtlas);
    if (blackAtlas) addTiles(config.blackTiles, blackAtlas);
    addTiles(config.borderTiles || [], greenhouseAtlas);
}

async function loadFloorLabelFont() {
    const font = await PIXI.Assets.load(new URL('../fonts/fields-of-mistria.fnt', document.baseURI).href);
    font.pages.forEach((page) => { page.texture.source.scaleMode = 'nearest'; });
    return font;
}

async function drawOverviewFloorLabels(intToken) {
    const font = await loadFloorLabelFont();
    if (intToken !== intSurfaceDrawToken || !objContainer_Wrapper) return;

    objContainers.floorLabels = new PIXI.Container();
    objContainers.floorLabels.zIndex = objZindex_Containers.grid + 0.5;
    objContainers.floorLabels.eventMode = 'none';
    objContainer_Wrapper.addChild(objContainers.floorLabels);

    [
        ['farmhouse_upper', 'upper floor'],
        ['farmhouse', 'ground floor'],
    ].forEach(([id, text]) => {
        const room = getHouseOverviewRooms().find((entry) => entry.id === id);
        if (!room) return;
        const bounds = getRoomContentBounds(objRoomPlanner.rooms[id]);
        const label = new PIXI.BitmapText({
            text,
            style: { fontFamily: font.fontFamily, fontSize: font.baseMeasurementFontSize },
        });
        label.anchor.set(0.5, 1);
        label.eventMode = 'none';
        label.position.set(
            (room.x + (bounds.minX + bounds.maxX) / 2) * intGridCellSize,
            (room.y + bounds.minY) * intGridCellSize - 2,
        );
        objContainers.floorLabels.addChild(label);
    });
    syncOverviewFloorLabels();
}

function syncOverviewFloorLabels() {
    if (!objContainers.floorLabels) return;
    objContainers.floorLabels.visible = !objMistriaDataPlanner.options.has('mode_hide_floor_labels');
}

function dragMap(objCellCoord) {
    if (!bolIsDragging) return;
    if (objPrevCellCoord.x === objCellCoord.x && objPrevCellCoord.y === objCellCoord.y) {
        objPrevCellCoord = objCellCoord;
        return;
    }
    objPrevCellCoord = objCellCoord;

    objMistriaDataPlanner.offsetCanvas = {
        x: objStartOffset.x - (objStartCellCoord.eventX - objCellCoord.eventX),
        y: objStartOffset.y - (objStartCellCoord.eventY - objCellCoord.eventY),
    };
    resize();
}


function drawGrassFix() {
    //destroy previously drawn elements
    if (objContainers.grassFix !== null) {
        objContainer_Wrapper.removeChild(objContainers.grassFix);
        objContainers.grassFix.destroy();
        objContainers.grassFix = null
    }
    if (strActiveLocation !== 'farm') return;

    //init container
    objContainers.grassFix = new PIXI.Container();
    objContainer_Wrapper.addChild(objContainers.grassFix);
    objContainers.grassFix.zIndex = objZindex_Containers.grassFix;

    arrGrassFixCoord.forEach(function (arrTileCoord) {
        const x = arrTileCoord[0];
        const y = arrTileCoord[1];
        const texture = sprites.getGrass(`spr_farm_ground_grass_${objMistriaDataPlanner.season === 'fall' ? 'autumn' : objMistriaDataPlanner.season}`, [0, 0, 0, 0, 0, 0, 0, 0])
        const elemSprite = new PIXI.Sprite(texture);
        elemSprite.position.set(x * intGridCellSize, y * intGridCellSize);
        objContainers.grassFix.addChild(elemSprite);
    });

    resizeContainers();
}

const slice2D = (arr, startX, endX, startY, endY) => {
    return arr.slice(startY, endY + 1).map(subArr => subArr.slice(startX, endX + 1))
}


function selectionAnchorOrigin() {
    const coords = Object.values(objSelectionItems?.objItemCounts || {}).flat();
    if (!coords.length) {
        return { x: 0, y: 0 };
    }
    return {
        x: Math.min(...coords.map((coord) => coord[0])),
        y: Math.min(...coords.map((coord) => coord[1])),
    };
}

function calculateOffsetSection(objCellCoord) {
    if (!objSelectionSection || strMode !== 'selection_mode') {
        return { x: 0, y: 0 };
    }

    const origin = selectionAnchorOrigin();
    return { x: origin.x - objCellCoord.x, y: origin.y - objCellCoord.y };
}

function snapToOriginParity(value, origin) {
    const delta = (((value % 2) - (origin % 2)) % 2 + 2) % 2;
    return Math.max(0, value - delta);
}

function toggleAdditionalControls() {
    if (strMode === 'surface_mode') {
        $('#section_rotate_button').hide();
        $('#section_controls').removeClass('has_section').addClass('has_item');
    } else if ((!objSelectionSection || strMode !== 'selection_mode' || bolIsDraggingSection) && strMode !== 'drawing_mode') {
        ;
        $('#section_controls').removeClass('has_section').removeClass('has_item');
    } else if (strMode === 'selection_mode') {
        $('#section_controls').addClass('has_section');
    } else if (strMode === 'drawing_mode') {
        $('#section_rotate_button').hide();
        $('#section_controls').addClass('has_item');

        const directions = ['east', 'north', 'west', 'south'];
        const arrAvailableDirections = [];
        directions.forEach((strDirection) => {
            if (objSpriteCategories[strDirection].includes(intCurrentlyDrawing)) {
                arrAvailableDirections.push(strDirection);
            }
        });

        const intAvailableDirectionsCount = arrAvailableDirections.length;
        if (intAvailableDirectionsCount > 1 || itemVariantCount(intCurrentlyDrawing) > 1) {
            $('#section_rotate_button').show();
        }
    }
}

function itemVariantCount(intItemIndex) {
    if (!intItemIndex || typeof sprites === 'undefined') return 0;
    return sprites.variantCount(objKeyItemDict[intItemIndex].at(-1), getPlannerSeason());
}

function variantColorForIndex(intIndex, intCount) {
    return `v${Math.ceil(100 * intIndex / intCount)}`;
}

function variantIndexForColor(strColor, intCount) {
    const match = /^v(\d+)$/.exec(strColor || '');
    if (!match) return intCount - 1;
    return Math.min(intCount - 1, Math.floor(intCount * Number(match[1]) / 100));
}

function variantIconUrl(intItemIndex, intIndex) {
    return `../images/variants/${objKeyItemDict[intItemIndex].at(-1)}_${getPlannerSeason()}_${intIndex}.png`;
}

function createTipVariants(intItemIndex) {
    const intCount = itemVariantCount(intItemIndex);
    const intSelected = intCurrentlyDrawing === intItemIndex ? variantIndexForColor(strCurrentColor, intCount) : -1;

    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.innerHTML = `<div class="direction_icons variant_icons">${Array.from({ length: intCount }, (_, intIndex) => `
        <div class="direction_icon variant_icon dropdown-item-drawable${intIndex === intSelected ? ' selected' : ''}" data-key="${intItemIndex}" data-color="${variantColorForIndex(intIndex, intCount)}">
            <img src="${variantIconUrl(intItemIndex, intIndex)}" alt="">
        </div>`).join('')}</div>`;
    return tip;
}

function groupDropdownItemsByKey() {
    const objItemsByKey = {};
    document.querySelectorAll('.dropdown-item[data-key]').forEach((el) => {
        (objItemsByKey[el.getAttribute('data-key')] ??= []).push(el);
    });
    return objItemsByKey;
}

function initVariantTips() {
    const setVariantItems = new Set();
    $('.dropdown-item.dropdown-item-drawable[data-key]').each(function () {
        const intItemIndex = parseInt($(this).attr('data-key'));
        if (sprites.hasSpriteVariants(objKeyItemDict[intItemIndex].at(-1))) setVariantItems.add(intItemIndex);
    });

    const objDropdownItemsByKey = groupDropdownItemsByKey();
    setVariantItems.forEach((intItemIndex) => {
        tippy(objDropdownItemsByKey[intItemIndex] || [], {
            content: '',
            onShow(instance) {
                if (itemVariantCount(intItemIndex) < 2) return false;
                instance.setContent(createTipVariants(intItemIndex));
            },
            appendTo: () => document.body,
            interactive: true,
            maxWidth: 370,
            delay: [500, 50],
        });
    });
}

function cycleVariant() {
    const intCount = itemVariantCount(intCurrentlyDrawing);
    if (intCount < 2) return false;
    const intNext = (variantIndexForColor(strCurrentColor, intCount) + 1) % intCount;
    updateCurrentlyDrawing(intCurrentlyDrawing, strCurrentDirection, variantColorForIndex(intNext, intCount));
    moveTempSection(lastMousePosition);
    return true;
}
function selectionHovered(objCellCoord) {
    if (!objSelectionSection || strMode !== 'selection_mode') {
        return false;
    }

    if (objSelectionItems.arrCoords.includes(JSON.stringify([objCellCoord.x, objCellCoord.y]))) {
        return true;
    }

    // if (strMode === 'selection_mode' &&
    //     (
    //         objCellCoord.x >= objSelectionSection.x0 &&
    //         objCellCoord.x <= objSelectionSection.x1 &&
    //         objCellCoord.y >= objSelectionSection.y0 &&
    //         objCellCoord.y <= objSelectionSection.y1
    //     )
    // ) {
    //     return true;
    // }
    return false;
}

function getSprite(intItemIndex, arrNeighbours = [0, 0, 0, 0, 0, 0, 0, 0], strDirection = strCurrentDirection, strColor = strCurrentColor) {
    let sprite;
    const strSpriteKey = objKeyItemDict[intItemIndex].at(-1);
    const season = getPlannerSeason();

    if (objSpriteCategories.soil.includes(intItemIndex)) {
        switch (intItemIndex) {
            case 1: //ground
                sprite = sprites.get(`spr_main_exteriors_${season === 'fall' ? 'autumn' : season}`);
                break;
            case 3: //tilled wet
                sprite = sprites.getSoil(`spr_farm_ground_soil_${season === 'fall' ? 'autumn' : season}_watered`, arrNeighbours)
                break;
            case 2: //tilled
                sprite = sprites.getSoil(`spr_farm_ground_soil_${season === 'fall' ? 'autumn' : season}_plow`, arrNeighbours)
                break;
            case 4: //grass
                sprite = sprites.getGrass(`spr_farm_ground_grass_${season === 'fall' ? 'autumn' : season}`, arrNeighbours)
                break;
        }
    } else if (objSpriteCategories.crops.includes(intItemIndex)) {
        sprite = sprites.getCrop(strSpriteKey, season, getLocationConfig()?.group === 'Greenhouse');
    } else if (objSpriteCategories.fences.includes(intItemIndex) || objSpriteCategories.counter.includes(intItemIndex)) {
        sprite = sprites.getFence(strSpriteKey, arrNeighbours, season);
    } else {
        sprite = sprites.get(strSpriteKey, { season, direction: strDirection, color: strColor });
    }

    return bindGrassOutline(sprite);
}

const GRASS_OUTLINE_ZINDEX = 12;
const mapGrassOutlineLayers = new WeakMap();

function grassOutlineLayer(objContainer) {
    let layer = mapGrassOutlineLayers.get(objContainer);
    if (!layer || layer.destroyed) {
        layer = new PIXI.RenderLayer();
        layer.zIndex = GRASS_OUTLINE_ZINDEX;
        objContainer.addChild(layer);
        mapGrassOutlineLayers.set(objContainer, layer);
    }
    return layer;
}

function bindGrassOutline(sprite) {
    const outline = sprite?.outlineSprite;
    if (!outline) return sprite;

    const detach = () => outline.parentRenderLayer?.detach(outline);
    sprite.on('added', (parent) => {
        if (parent !== objContainers.ee && parent !== objContainers.farmScenery) return;
        grassOutlineLayer(parent).attach(outline);
    });
    sprite.on('removed', detach);
    sprite.on('destroyed', detach);
    return sprite;
}

function getTopLeftCornerItem(objCellCoord, bolForceTwosOnly = false) {
    //snap to grid
    let bolTwosOnly = false;
    let arrSize = [0, 0];
    if (bolForceTwosOnly) {
        bolTwosOnly = true;
    }

    if (strMode === 'drawing_mode') {
        if (!bolForceTwosOnly) {
            bolTwosOnly = (objSpriteCategories.soil.includes(intCurrentlyDrawing) || objSpriteCategories.crops.includes(intCurrentlyDrawing) || objSpriteCategories.on_twos_only.includes(intCurrentlyDrawing)) ? true : false;
        }
        const sprite = getSprite(intCurrentlyDrawing, [0, 0, 0, 0, 0, 0, 0, 0], strCurrentDirection, strCurrentColor);
        arrSize = sprite.meta.size;
    }

    let objCoord = {
        x: objCellCoord.x,
        y: objCellCoord.y,
    };

    if (bolTwosOnly) {
        objCoord = {
            x: objCoord.x - (objCoord.x % 2),
            y: objCoord.y - (objCoord.y % 2)
        };
    }

    // do not allow out of bounds - top, left
    objCoord = {
        x: Math.max(0, objCoord.x),
        y: Math.max(0, objCoord.y),
    };

    // do not allow out of bounds - bottom, right
    if (objCoord.x + arrSize[0] > objGrid.x) {
        objCoord.x = objGrid.x - arrSize[0];
    }
    if (objCoord.y + arrSize[1] > objGrid.y) {
        objCoord.y = objGrid.y - arrSize[1];
    }

    return [objCoord, arrSize];
}

function getSelection(objCellCoord) {

    if (objSelectionSection) {
        return objSelectionSection;
    }

    let objSelectionStep = { x: 1, y: 1 }
    let coordStart = bolIsDragging ? objStartCellCoord : objCellCoord;

    if (strMode === 'drawing_mode') {
        const [coord, arrSize] = getTopLeftCornerItem(bolIsDragging ? objStartCellCoord : objCellCoord);
        coordStart = coord;
        objSelectionStep = {
            x: arrSize[0],
            y: arrSize[1]
        }
    }

    const dirX = (objCellCoord.x >= coordStart.x) ? +1 : -1
    const dirY = (objCellCoord.y >= coordStart.y) ? +1 : -1

    if (strMode === 'drawing_mode' && objSpriteCategories.soil.includes(intCurrentlyDrawing) || objSpriteCategories.crops.includes(intCurrentlyDrawing) || objSpriteCategories.fences.includes(intCurrentlyDrawing)) {
        if (dirX < 0) {
            coordStart.x = coordStart.x + 1;
        }
        if (dirY < 0) {
            coordStart.y = coordStart.y + 1;
        }
    }

    let objSelection = {
        x0: Math.min(coordStart.x, objCellCoord.x),
        y0: Math.min(coordStart.y, objCellCoord.y),
        x1: Math.max(coordStart.x, objCellCoord.x),
        y1: Math.max(coordStart.y, objCellCoord.y),
    }

    const intSelectionWidth = objSelection.x1 - objSelection.x0;
    const intSelectionHeight = objSelection.y1 - objSelection.y0;

    const cols = Math.floor(intSelectionWidth / objSelectionStep.x) + 1;
    const rows = Math.floor(intSelectionHeight / objSelectionStep.y) + 1;

    const intSeletctionWidthItem = cols * objSelectionStep.x;
    const intSeletctionHeightItem = rows * objSelectionStep.y;

    objCellCoord = {
        x: objCellCoord.x + (intSeletctionWidthItem - intSelectionWidth - 1) * dirX,
        y: objCellCoord.y + (intSeletctionHeightItem - intSelectionHeight - 1) * dirY
    }

    objSelection = {
        x0: Math.min(coordStart.x, objCellCoord.x),
        y0: Math.min(coordStart.y, objCellCoord.y),
        x1: Math.max(coordStart.x, objCellCoord.x),
        y1: Math.max(coordStart.y, objCellCoord.y),
    }

    return objSelection;
}

function getPlannerSpriteContainer(strContainer, intItemIndex, x, y) {
    if (
        strContainer === 'ee'
        && strActiveLocation === 'farm'
        && arrDefaultElements.includes(`${x},${y}`)
    ) {
        if (objContainers.farmScenery === null) {
            objContainers.farmScenery = new PIXI.Container();
            objContainers.farmScenery.sortableChildren = true;
            objContainers.farmScenery.zIndex = objZindex_Containers.farmScenery;
            objContainer_Wrapper.addChild(objContainers.farmScenery);
        }
        return objContainers.farmScenery;
    }
    return objContainers[strContainer];
}

const PLANNER_LIGHT_SIZE = {
    small: 64,
    xs: 48,
    circle_twenty_four: 24,
    circle_forty_eight_weak: 48,
    circle_sixty_four: 64,
    circle_eighty: 80,
    circle_eighty_eight: 88,
    circle_ninety_six: 96,
    circle_hundred: 100,
    circle_hundred_twelve: 112,
    circle_hundred_twenty_four: 124,
    circle_hundred_twenty_eight: 128,
    circle_hundred_thirty_six: 136,
    circle_hundred_forty_eight: 148,
    circle_hundred_fifty_two: 152,
};
const PLANNER_NIGHT = [158, 141, 192];

const PLANNER_LIGHT_BANDS = {
    full: [
        { radius: 1 / 3, color: [201, 192, 220] },
        { radius: 2 / 3, color: [182, 170, 208] },
        { radius: 1, color: [167, 152, 198] },
    ],
    weak: [
        { radius: 2 / 3, color: [201, 192, 220] },
        { radius: 1, color: [182, 170, 208] },
    ],
};
const PLANNER_WEAK_LIGHTS = new Set(['circle_forty_eight_weak']);
const mapPlannerLightMasks = new Map();

function plannerLightMask(size, strKind) {
    const strKey = `${size}:${strKind}`;
    const cached = mapPlannerLightMasks.get(strKey);
    if (cached) return cached;

    const bands = PLANNER_LIGHT_BANDS[strKind];
    const mask = document.createElement('canvas');
    mask.width = size;
    mask.height = size;
    const maskContext = mask.getContext('2d');
    const image = maskContext.createImageData(size, size);
    const origin = size / 2;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const distance = Math.hypot(x + 0.5 - origin, y + 0.5 - origin) / origin;
            const band = bands.find((entry) => distance <= entry.radius);
            const color = band ? band.color : PLANNER_NIGHT;
            const index = (y * size + x) * 4;
            image.data[index] = color[0];
            image.data[index + 1] = color[1];
            image.data[index + 2] = color[2];
            image.data[index + 3] = 255;
        }
    }
    maskContext.putImageData(image, 0, 0);
    mapPlannerLightMasks.set(strKey, mask);
    return mask;
}

function plannerLightSource(meta) {
    if (meta?.interaction_turn_on?.light) return meta.interaction_turn_on;
    if (meta?.light_always_on?.light) return meta.light_always_on;
    return null;
}

function getItemSprinklerRadius(intItemIndex, sprite = null) {
    const meta = sprite?.meta || getSprite(intItemIndex)?.meta;
    const radius = Number(meta?.sprinkler);
    if (!radius) return null;
    return {
        radius,
        size: meta.size || [2, 2],
    };
}

function clearSprinklerRadius() {
    if (objContainers.sprinkler?.parent) {
        objContainers.sprinkler.parent.removeChild(objContainers.sprinkler);
    }
    if (objContainers.sprinkler) {
        objContainers.sprinkler.destroy({ children: true });
    }
    objContainers.sprinkler = null;
}

function addSprinklerCoverage(covered, x, y, sprinkler) {
    const reach = sprinkler.radius * 2;
    const width = sprinkler.size[0];
    const height = sprinkler.size[1];
    for (let yy = y - reach; yy < y + height + reach; yy++) {
        for (let xx = x - reach; xx < x + width + reach; xx++) {
            if (xx < 0 || yy < 0 || xx >= objGrid.x || yy >= objGrid.y) continue;
            covered.add(`${xx},${yy}`);
        }
    }
}

function collectSprinklerCoverage() {
    const covered = new Set();

    for (let y = 0; y < objGridCombined.main_corner.length; y++) {
        for (let x = 0; x < objGridCombined.main_corner[y].length; x++) {
            Object.entries(objGridCombined.main_corner[y][x]).forEach(([strItemIndex, item]) => {
                const sprinkler = getItemSprinklerRadius(parseInt(strItemIndex), item?.sprite);
                if (!sprinkler) return;
                addSprinklerCoverage(covered, x, y, sprinkler);
            });
        }
    }

    if (objContainers.cursor && objGridCombined.cursor_corner) {
        const originX = Math.round(objContainers.cursor.position.x / intGridCellSize);
        const originY = Math.round(objContainers.cursor.position.y / intGridCellSize);
        for (let y = 0; y < objGridCombined.cursor_corner.length; y++) {
            for (let x = 0; x < objGridCombined.cursor_corner[y].length; x++) {
                Object.entries(objGridCombined.cursor_corner[y][x]).forEach(([strItemIndex, item]) => {
                    const sprinkler = getItemSprinklerRadius(parseInt(strItemIndex), item?.sprite);
                    if (!sprinkler) return;
                    addSprinklerCoverage(covered, originX + x, originY + y, sprinkler);
                });
            }
        }
    }

    return covered;
}

function drawSprinklerRadius() {
    clearSprinklerRadius();
    if (!objMistriaDataPlanner.options.has('mode_sprinkler')) return;

    const covered = collectSprinklerCoverage();
    if (!covered.size) return;

    const cell = intGridCellSize;
    const border = 2;
    const fill = new PIXI.Graphics();
    const outline = new PIXI.Graphics();

    covered.forEach((key) => {
        const [x, y] = key.split(',').map(Number);
        const px = x * cell;
        const py = y * cell;
        fill.rect(px, py, cell, cell);

        if (!covered.has(`${x},${y - 1}`)) outline.rect(px, py, cell, border);
        if (!covered.has(`${x},${y + 1}`)) outline.rect(px, py + cell - border, cell, border);
        if (!covered.has(`${x - 1},${y}`)) outline.rect(px, py, border, cell);
        if (!covered.has(`${x + 1},${y}`)) outline.rect(px + cell - border, py, border, cell);
    });
    fill.fill({ color: 0x4aa3ff, alpha: 0.28 });
    outline.fill({ color: 0x2b7fd4, alpha: 0.85 });

    objContainers.sprinkler = new PIXI.Container();
    objContainers.sprinkler.zIndex = objZindex_Containers.sprinkler;
    objContainers.sprinkler.addChild(fill);
    objContainers.sprinkler.addChild(outline);
    objContainer_Wrapper.addChild(objContainers.sprinkler);
    resizeContainers();
}

function drawNightLighting() {
    if (objContainers.lighting?.parent) {
        objContainers.lighting.parent.removeChild(objContainers.lighting);
    }
    if (objContainers.lighting) {
        objContainers.lighting.destroy({ children: true, texture: true, textureSource: true });
    }
    objContainers.lighting = null;

    if (!objMistriaDataPlanner.options.has('mode_night')) return;

    const lights = [];
    for (let y = 0; y < objGridCombined.main_corner.length; y++) {
        for (let x = 0; x < objGridCombined.main_corner[y].length; x++) {
            Object.values(objGridCombined.main_corner[y][x]).forEach((item) => {
                const sprite = item.sprite;
                const lightData = plannerLightSource(sprite?.meta);
                if (!lightData) return;
                const spriteOffset = sprite.meta.offset || [0, 0];
                const lightOffset = lightData.light_offset || [0, 0];
                lights.push({
                    x: sprite.x + spriteOffset[0] + lightOffset[0],
                    y: sprite.y + spriteOffset[1] + lightOffset[1],
                    size: PLANNER_LIGHT_SIZE[lightData.light] || 80,
                    kind: PLANNER_WEAK_LIGHTS.has(lightData.light) ? 'weak' : 'full',
                });
            });
        }
    }

    const night = `rgb(${PLANNER_NIGHT.join(',')})`;
    const canvas = document.createElement('canvas');
    canvas.width = objCanvasDefault.width;
    canvas.height = objCanvasDefault.height;
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.fillStyle = night;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.globalCompositeOperation = 'lighten';
    lights.forEach((light) => {
        context.drawImage(
            plannerLightMask(light.size, light.kind),
            Math.round(light.x - light.size / 2),
            Math.round(light.y - light.size / 2),
        );
    });

    const texture = PIXI.Texture.from(canvas);
    texture.source.scaleMode = 'nearest';
    const sprite = new PIXI.Sprite(texture);
    sprite.blendMode = 'multiply';
    objContainers.lighting = new PIXI.Container();
    objContainers.lighting.zIndex = objZindex_Containers.lighting;
    objContainers.lighting.addChild(sprite);
    objContainer_Wrapper.addChild(objContainers.lighting);
}

function drawPlanner(objSize = objGrid, objTopCorner = { x: 0, y: 0 }, strGrid = 'main_corner', strContainer = 'ee', bolRefreshNight = true) {
    const startTime = performance.now()

    if (objContainers[strContainer] === null) {
        //init container
        objContainers[strContainer] = new PIXI.Container();
        objContainers[strContainer].sortableChildren = true;
        objContainer_Wrapper.addChild(objContainers[strContainer]);
        objContainers[strContainer].zIndex = objZindex_Containers[strContainer];
    }

    for (let y = objTopCorner.y; y < objSize.y; y++) {
        for (let x = objTopCorner.x; x < objSize.x; x++) {
            const objCell = objGridCombined[strGrid][y - objTopCorner.y][x - objTopCorner.x];
            Object.keys(objCell).forEach(function (strItemIndex) {
                const intItemIndex = parseInt(strItemIndex);
                const sprite = objCell[intItemIndex].sprite;
                getPlannerSpriteContainer(strContainer, intItemIndex, x, y).addChild(sprite);
            });
        }
    }

    const endTime = performance.now()
    // console.log(`drawPlanner - ${endTime - startTime} milliseconds`)

    if (strContainer == 'ee') {
        testValidate();
        if (bolRefreshNight) {
            drawNightLighting();
            drawSprinklerRadius();
        }
    }
}

function drawPlannerRegion(objSection, strContainer = 'ee', bolRefreshNight = false) {
    if (objContainers[strContainer] === null) {
        objContainers[strContainer] = new PIXI.Container();
        objContainers[strContainer].sortableChildren = true;
        objContainer_Wrapper.addChild(objContainers[strContainer]);
        objContainers[strContainer].zIndex = objZindex_Containers[strContainer];
    }

    const section = {
        x0: Math.max(objSection.x0, 0),
        y0: Math.max(objSection.y0, 0),
        x1: Math.min(objSection.x1, objGrid.x),
        y1: Math.min(objSection.y1, objGrid.y),
    };

    for (let y = section.y0; y < section.y1; y++) {
        for (let x = section.x0; x < section.x1; x++) {
            const objCell = objGridCombined.main_corner[y][x];
            if (!objCell) continue;
            Object.keys(objCell).forEach((strItemIndex) => {
                const intItemIndex = parseInt(strItemIndex);
                const sprite = objCell[intItemIndex].sprite;
                if (!sprite) return;
                getPlannerSpriteContainer(strContainer, intItemIndex, x, y).addChild(sprite);
            });
        }
    }

    if (strContainer === 'ee') {
        testValidate();
        if (bolRefreshNight) {
            drawNightLighting();
            drawSprinklerRadius();
        }
    }
}

function resetDrawingVariables() {
    endChildSnap();
    bolIsDragging = false;
    bolIsDraggingSection = false;
    bolSectionLeftStartCell = false;
    bolMoveHistoryOpen = false;
    objDraggingSectionOffset = { x: 0, y: 0 };
    bolPreventDrawing = false;
    bolPickup = false;

    objStartCellCoord = { x: 0, y: 0 };
    objStartOffset = { x: 0, y: 0 };
    objPrevCellCoord = { x: 0, y: 0 };
}

function updateCurrentlyDrawing(intItemIndex = false, strDirection = false, strColor = false) {
    intCurrentlyDrawing = intItemIndex;
    strCurrentDirection = strDirection;
    strCurrentColor = strColor;
    $(`[data-key]`).removeClass('selected');
    const bolVariant = /^v\d+$/.test(strColor || '');
    $(`[data-key="${intCurrentlyDrawing}"]${strColor && !bolVariant ? '[data-color="' + strColor + '"]' : ''}`).not('.variant_icon').addClass('selected');

    updateCursorMode('drawing_mode');
    generateTempSection();
    toggleAdditionalControls();
    pushRecentItem(intItemIndex, strDirection, strColor);
}

function updateCursorMode(strModeTemp = false) {
    // let strMode = 'dragging_mode'; // drawing_mode, selection_mode
    strMode = strModeTemp;

    clearSurfaceBrush();
    clearTempSection();
    objSelectionSection = false;
    $('#canvas_wrapper').css('cursor', '');
    objSelectionItems = false;
    toggleAdditionalControls();


    $('.tab').removeClass('active');
    $(`.tab[data-tab="${strMode}"]`).addClass('active');
    if (strMode == 'dragging_mode') {
        $('#page').addClass('dragging_mode');
    } else {
        $('#page').removeClass('dragging_mode');

        if (strMode !== 'drawing_mode') {
            intCurrentlyDrawing = false;
            strCurrentDirection = false;
            strCurrentColor = false;
            $(`[data-key]`).removeClass('selected');
            endChildSnap();
        }
    }

    if (strMode == 'selection_mode') {
        // objContainer_Wrapper.interactiveChildren = true;
        generateTempSection();
    } else {
        // objContainer_Wrapper.interactiveChildren = false;
    }

    updateChecklist();
}

function canPlaceBridge(objSelection) {

    const strBrigeGap = '[0,0,2,2,4,4,4,4,4,4,4,4,2,2,0,0]';

    const arrGrid_CollisionSlice = slice2D(arrGrid_Collision, objSelection.x0, objSelection.x1, objSelection.y0, objSelection.y1);
    const intBridgeWidth = arrGrid_CollisionSlice.length;

    if (strBrigeGap === JSON.stringify(arrGrid_CollisionSlice[0]) && strBrigeGap === JSON.stringify(arrGrid_CollisionSlice[intBridgeWidth - 1])) {
        return true;
    }
    return false;
}
let mapCellToHost = new Map();
let mapChildHosts = new Map();
let mapSlotAt = new Map();
let objSnapHost = null;
let bolChildHostsDirty = true;

function furnitureRecord(intItemIndex) {
    const key = objKeyItemDict?.[intItemIndex]?.[0];
    return sprites?.objectData?.furniture?.[key] || null;
}

function furnitureSortMeta(intItemIndex, direction) {
    const record = furnitureRecord(intItemIndex);
    if (!record) return {};
    const facing = direction === 'west' ? 'east' : (direction && direction !== 'none' ? direction : 'south');
    const variation = record[facing] || record.south || {};
    return {
        offset: variation.offset || [0, 0],
        depth_offset: record.depth_offset || 0,
        depth_to_floor: record.depth_to_floor,
        rug: record.rug,
    };
}

function raiseAboveHost(sprite, slot) {
    const placed = objGridCombined.main_corner?.[slot.hostY]?.[slot.hostX]?.[slot.hostItem];
    const hostZ = placed?.sprite
        ? placed.sprite.zIndex
        : getZindexbySpriteIndex(
            slot.hostItem,
            slot.hostY,
            { meta: furnitureSortMeta(slot.hostItem, placed?.direction) },
            slot.hostX,
        );
    if (sprite.zIndex <= hostZ) sprite.zIndex = hostZ + 1;
}

function childGridCells(record) {
    const [width, height] = record.size || [2, 2];
    const grid = record.child_grid;
    if (!grid) return [];
    if (Array.isArray(grid)) {
        const cells = [];
        grid.forEach((row, y) => {
            [...row].forEach((mark, x) => {
                if (mark === '1') cells.push({ x, y });
            });
        });
        return cells;
    }
    const cells = [];
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) cells.push({ x, y });
    }
    return cells;
}

function rotateChildCell(x, y, width, height, direction) {
    if (direction === 'east') return { x: y, y: width - 1 - x };
    if (direction === 'west') return { x: height - 1 - y, y: width - 1 - x };
    if (direction === 'north') return { x: width - 1 - x, y: height - 1 - y };
    return { x, y };
}

function childGridPixelOffset(record, direction) {
    const facing = direction === 'west' ? 'east' : (direction && direction !== 'none' ? direction : 'south');
    const offset = record[facing]?.child_grid_offset || record.child_grid_offset || [0, 0];
    return direction === 'west' ? [-offset[0], offset[1]] : offset;
}

function isFloorLayerItem(intItemIndex) {
    if (isGrassTile(intItemIndex) || objSpriteCategories.soil?.includes(intItemIndex)) return true;
    if (objSpriteCategories.rug?.includes(intItemIndex) || objSpriteCategories.depth_to_floor?.includes(intItemIndex)) return true;
    const record = furnitureRecord(intItemIndex);
    return !!(record?.rug || record?.depth_to_floor);
}

function itemCanSitOnFurniture(intItemIndex) {
    if (isFloorLayerItem(intItemIndex)) return false;
    const record = furnitureRecord(intItemIndex);
    return !record || record.can_be_child !== false;
}

function heldItemCanSitOnFurniture() {
    return itemCanSitOnFurniture(intCurrentlyDrawing);
}

function snapCandidateItem() {
    if (strMode === 'drawing_mode') return intCurrentlyDrawing;
    if (!bolIsDraggingSection || !objGridCombined.cursor_corner) return null;

    let intFound = null;
    for (const arrRow of objGridCombined.cursor_corner) {
        for (const objCell of arrRow) {
            for (const strItemIndex of Object.keys(objCell)) {
                if (intFound !== null) return null;
                intFound = parseInt(strItemIndex);
            }
        }
    }
    return intFound;
}

function rebuildChildHosts() {
    mapCellToHost = new Map();
    mapChildHosts = new Map();
    mapSlotAt = new Map();
    bolChildHostsDirty = false;
    if (!objGridCombined.main_corner?.length) return;

    for (let y = 0; y < objGridCombined.main_corner.length; y++) {
        for (let x = 0; x < objGridCombined.main_corner[y].length; x++) {
            const cell = objGridCombined.main_corner[y][x];
            if (!cell) continue;
            Object.keys(cell).forEach((strItemIndex) => {
                const intItemIndex = parseInt(strItemIndex);
                const record = furnitureRecord(intItemIndex);
                const cells = record ? childGridCells(record) : [];
                if (!cells.length) return;
                const direction = cell[intItemIndex]?.direction || 'south';
                const [width, height] = record.size || [2, 2];
                const rotated = direction === 'east' || direction === 'west';
                const spanX = rotated ? height : width;
                const spanY = rotated ? width : height;
                const [ox, oy] = childGridPixelOffset(record, direction);
                const hostKey = `${intItemIndex}:${x}:${y}`;
                const slots = cells.map((local) => {
                    const turned = rotateChildCell(local.x, local.y, width, height, direction);
                    return { x: x + turned.x, y: y + turned.y, ox, oy };
                });
                mapChildHosts.set(hostKey, { itemIndex: intItemIndex, x, y, slots });
                for (let ly = 0; ly < spanY; ly++) {
                    for (let lx = 0; lx < spanX; lx++) {
                        const key = `${x + lx},${y + ly}`;
                        if (!mapCellToHost.has(key)) mapCellToHost.set(key, hostKey);
                    }
                }
                slots.forEach((slot) => {
                    const key = `${slot.x},${slot.y}`;
                    if (!mapSlotAt.has(key)) {
                        mapSlotAt.set(key, { ...slot, hostItem: intItemIndex, hostX: x, hostY: y, hostKey });
                    }
                });
            });
        }
    }
}

function ensureChildHosts() {
    if (bolChildHostsDirty) rebuildChildHosts();
}

function childOnSlot(intItemIndex, x, y) {
    ensureChildHosts();
    if (isFloorLayerItem(intItemIndex)) return null;
    const slot = mapSlotAt.get(`${x},${y}`);
    if (!slot) return null;
    if (slot.hostItem === intItemIndex && slot.hostX === x && slot.hostY === y) return null;
    return slot;
}

function visualCellsForItem(intItemIndex, x, y) {
    const placed = objGridCombined.main_corner[y]?.[x]?.[intItemIndex];
    const size = placed?.sprite?.meta?.size || [1, 1];
    const slot = childOnSlot(intItemIndex, x, y);
    const left = x * intGridCellSize + (slot ? slot.ox : 0);
    const top = y * intGridCellSize + (slot ? slot.oy : 0);
    const right = left + size[0] * intGridCellSize;
    const bottom = top + size[1] * intGridCellSize;
    return {
        x0: Math.floor(left / intGridCellSize),
        y0: Math.floor(top / intGridCellSize),
        x1: Math.floor((right - 1) / intGridCellSize),
        y1: Math.floor((bottom - 1) / intGridCellSize),
    };
}

function isGrassTile(intItemIndex) {
    return intItemIndex === objSoilIndex.grass;
}

function childrenOverlappingSection(section) {
    ensureChildHosts();
    const overlapping = [];
    mapSlotAt.forEach((slot) => {
        const cell = objGridCombined.main_corner[slot.y]?.[slot.x];
        if (!cell) return;
        Object.keys(cell).forEach((childIndex) => {
            const childItem = parseInt(childIndex);
            const sameHost = childItem === slot.hostItem && slot.x === slot.hostX && slot.y === slot.hostY;
            if (sameHost || isGrassTile(childItem) || objSpriteCategories.rug?.includes(childItem)) return;
            const cells = visualCellsForItem(childItem, slot.x, slot.y);
            const hits = cells.x1 >= section.x0 && cells.x0 <= section.x1
                && cells.y1 >= section.y0 && cells.y0 <= section.y1;
            if (!hits) return;
            overlapping.push({
                childIndex,
                x: slot.x,
                y: slot.y,
                z: cell[childIndex].sprite?.zIndex || 0,
            });
        });
    });
    return overlapping;
}

function preferPlacedChildren(seen, section) {
    const overlapping = childrenOverlappingSection(section);
    if (!overlapping.length) return;

    const click = section.x0 === section.x1 && section.y0 === section.y1;
    const hostAnchorInside = overlapping.some((item) => {
        const slot = mapSlotAt.get(`${item.x},${item.y}`);
        return slot
            && slot.hostX >= section.x0 && slot.hostX <= section.x1
            && slot.hostY >= section.y0 && slot.hostY <= section.y1;
    });
    if (!click && hostAnchorInside) return;

    if (click) {
        const top = overlapping.reduce((best, item) => item.z >= best.z ? item : best);
        Object.keys(seen).forEach((key) => delete seen[key]);
        seen[top.childIndex] = [[top.x, top.y]];
        return;
    }

    overlapping.forEach((item) => {
        const slot = mapSlotAt.get(`${item.x},${item.y}`);
        if (slot) delete seen[slot.hostItem];
        seen[item.childIndex] ??= [];
        const key = `${item.x},${item.y}`;
        if (!seen[item.childIndex].some((coord) => coord.join(',') === key)) {
            seen[item.childIndex].push([item.x, item.y]);
        }
    });
}

function omitUnderlyingRugs(seen) {
    const keys = Object.keys(seen);
    const hasItemAbove = keys.some((key) => !objSpriteCategories.rug?.includes(parseInt(key)));
    if (!hasItemAbove) return;
    keys.forEach((key) => {
        if (objSpriteCategories.rug?.includes(parseInt(key))) delete seen[key];
    });
}

function floorItemsUnder(seen) {
    const floors = {};
    const covered = new Set();
    Object.entries(seen).forEach(([itemIndex, coords]) => {
        const intItemIndex = parseInt(itemIndex);
        if (objSpriteCategories.rug?.includes(intItemIndex)) return;
        coords.forEach(([x, y]) => {
            const size = objGridCombined.main_corner[y]?.[x]?.[intItemIndex]?.sprite?.meta?.size || [1, 1];
            for (let dy = 0; dy < size[1]; dy++) {
                for (let dx = 0; dx < size[0]; dx++) covered.add(`${x + dx},${y + dy}`);
            }
        });
    });
    covered.forEach((key) => {
        const [x, y] = key.split(',').map(Number);
        Object.entries(objGridCombined.main_extend[y]?.[x] || {}).forEach(([itemIndex, entry]) => {
            const intItemIndex = parseInt(itemIndex);
            if (!objSpriteCategories.rug?.includes(intItemIndex)) return;
            const coord = entry.coord;
            if (seen[itemIndex]?.some((item) => item[0] === coord[0] && item[1] === coord[1])) return;
            floors[itemIndex] ??= [];
            if (!floors[itemIndex].some((item) => item[0] === coord[0] && item[1] === coord[1])) {
                floors[itemIndex].push(coord);
            }
        });
    });
    return floors;
}

function includeHostedChildren(seen) {
    ensureChildHosts();
    const pending = Object.entries(seen).flatMap(([itemIndex, coords]) =>
        coords.map((coord) => [itemIndex, coord[0], coord[1]])
    );
    const visitedHosts = new Set();
    while (pending.length) {
        const [itemIndex, x, y] = pending.pop();
        const hostKey = `${parseInt(itemIndex)}:${x}:${y}`;
        if (visitedHosts.has(hostKey)) continue;
        const host = mapChildHosts.get(hostKey);
        if (!host) continue;
        visitedHosts.add(hostKey);
        host.slots.forEach((slot) => {
            const cell = objGridCombined.main_corner[slot.y]?.[slot.x];
            if (!cell) return;
            Object.keys(cell).forEach((childIndex) => {
                const childItem = parseInt(childIndex);
                const sameHost = childItem === host.itemIndex && slot.x === host.x && slot.y === host.y;
                if (sameHost || isGrassTile(childItem) || objSpriteCategories.rug?.includes(childItem)) return;
                const key = `${slot.x},${slot.y}`;
                seen[childIndex] ??= [];
                if (seen[childIndex].some((coord) => coord.join(',') === key)) return;
                seen[childIndex].push([slot.x, slot.y]);
                pending.push([childIndex, slot.x, slot.y]);
            });
        });
    }
}

function hostedSlotInSelection(intItemIndex, x, y, seen) {
    ensureChildHosts();
    const slot = mapSlotAt.get(`${x},${y}`);
    if (!slot) return null;
    if (slot.hostItem === intItemIndex && slot.hostX === x && slot.hostY === y) return null;
    const hostCoords = seen[slot.hostItem] || seen[String(slot.hostItem)];
    if (!hostCoords?.some((coord) => coord[0] === slot.hostX && coord[1] === slot.hostY)) return null;
    return slot;
}

function endChildSnap() {
    objSnapHost = null;
}

function footprintOnHostSlots(x, y, arrSize, intHostItem) {
    ensureChildHosts();
    for (let dy = 0; dy < arrSize[1]; dy++) {
        for (let dx = 0; dx < arrSize[0]; dx++) {
            const slot = mapSlotAt.get(`${x + dx},${y + dy}`);
            if (!slot || slot.hostItem !== intHostItem) return false;
        }
    }
    return true;
}

function heldItemFootprint() {
    if (!objGridCombined.cursor_corner) return null;
    for (const arrRow of objGridCombined.cursor_corner) {
        for (const objCell of arrRow) {
            const item = Object.values(objCell)[0];
            if (item?.sprite?.meta?.size) return item.sprite.meta.size;
        }
    }
    return null;
}

    updateChecklist();
function snapSlotForCell(host, x, y) {
    const exact = host.slots.find((slot) => slot.x === x && slot.y === y) || null;
    const arrSize = heldItemFootprint();
    if (!arrSize) return exact;
    const fits = (slot) => footprintOnHostSlots(slot.x, slot.y, arrSize, host.itemIndex);
    if (exact && fits(exact)) return exact;

    let nearest = null;
    let intNearestDistance = Infinity;
    host.slots.forEach((slot) => {
        const intDistance = Math.abs(slot.x - x) + Math.abs(slot.y - y);
        if (intDistance < intNearestDistance && fits(slot)) {
            nearest = slot;
            intNearestDistance = intDistance;
        }
    });
    return nearest || exact;
}

function drawingSlotAt(x, y) {
    if (!objSnapHost) return null;
    const host = mapChildHosts.get(objSnapHost);
    if (!host || mapCellToHost.get(`${x},${y}`) !== objSnapHost) return null;
    return snapSlotForCell(host, x, y);
}

function hostUnderPlacement(x, y, intItemIndex) {
    if (!heldItemCanSitOnFurniture()) return null;
    ensureChildHosts();
    const slot = mapSlotAt.get(`${x},${y}`);
    if (!slot || slot.hostItem === intItemIndex) return null;
    return slot.hostItem;
}

function placeCursorItemSprites(shift) {
    if (!objGridCombined.cursor_corner) return;
    const ox = shift?.ox || 0;
    const oy = shift?.oy || 0;
    objGridCombined.cursor_corner.forEach((row, y) => {
        row.forEach((cell, x) => {
            Object.values(cell).forEach((item) => {
                const [hostOx, hostOy] = item.hostOffset || [0, 0];
                item.sprite?.position.set(
                    x * intGridCellSize + ox + hostOx,
                    y * intGridCellSize + oy + hostOy,
                );
            });
        });
    });
}

function drawingHostShift(cell) {
    if (!objSnapHost) return null;
    const host = mapChildHosts.get(objSnapHost);
    if (!host?.slots.length) return null;
    if (mapCellToHost.get(`${cell.x},${cell.y}`) !== objSnapHost) return null;
    const slot = snapSlotForCell(host, cell.x, cell.y);
    if (!slot) return { x: cell.x, y: cell.y, ox: host.slots[0].ox, oy: host.slots[0].oy };
    return { x: slot.x, y: slot.y, ox: slot.ox, oy: slot.oy };
}

function resolveChildSnap(cell) {
    const intItemIndex = snapCandidateItem();
    if (!intItemIndex || !itemCanSitOnFurniture(intItemIndex)) {
        endChildSnap();
        return cell;
    }
    ensureChildHosts();
    const hostKey = mapCellToHost.get(`${cell.x},${cell.y}`);
    const host = hostKey ? mapChildHosts.get(hostKey) : null;
    if (!host || host.itemIndex === intItemIndex) {
        endChildSnap();
        return cell;
    }
    objSnapHost = hostKey;
    return cell;
}

function applyPlannerItemPosition(sprite, intItemIndex, x, y) {
    const slot = childOnSlot(intItemIndex, x, y);
    sprite.position.set(
        x * intGridCellSize + (slot ? slot.ox : 0),
        y * intGridCellSize + (slot ? slot.oy : 0),
    );
    if (slot) raiseAboveHost(sprite, slot);
}

function ruleTokenAt(ruleGrid, localX, localY, direction) {
    if (typeof ruleGrid === 'string') return ruleGrid.charAt(0) || 'F';
    if (!Array.isArray(ruleGrid) || !ruleGrid.length) return 'F';

    const height = ruleGrid.length;
    const width = ruleGrid[0].length;
    const facing = direction && direction !== 'none' ? direction : 'south';
    if (facing === 'south') return ruleGrid[localY]?.[localX] || 'F';

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const rotated = rotateChildCell(x, y, width, height, facing);
            if (rotated.x === localX && rotated.y === localY) return ruleGrid[y][x];
        }
    }
    return 'F';
}

function roomCellAllowsRule(x, y, token) {
    if (token === 'A') return true;
    const grid = token === 'W' ? arrGrid_RoomWall : arrGrid_RoomFloor;
    return grid?.[y]?.[x] === 1;
}

function footprintBreaksRuleGrid(objSelection, ruleGrid, direction) {
    for (let y = objSelection.y0; y <= objSelection.y1; y++) {
        for (let x = objSelection.x0; x <= objSelection.x1; x++) {
            if (y < 0 || x < 0 || arrGrid_RoomFloor[y]?.[x] === undefined) continue;
            const token = ruleTokenAt(ruleGrid, x - objSelection.x0, y - objSelection.y0, direction);
            if (!roomCellAllowsRule(x, y, token)) return true;
        }
    }
    return false;
}

function checkTileHasCollision(objSelection, bolUseDiggableGrid = true, intItemIndex = false, direction = 'south', sprite = null) {
    // return false;

    if (bolUseDiggableGrid) {
        let placementGrid = arrGrid_Diggable;
        if (strActiveLocation !== 'farm' && intItemIndex !== false) {
            if (
                getLocationConfig().group === 'Greenhouse'
                && (
                    objSpriteCategories.soil.includes(intItemIndex)
                    || objSpriteCategories.crops.includes(intItemIndex)
                )
            ) {
                placementGrid = arrGrid_GreenhouseCrop;
            } else {
                const ruleGrid = furnitureRecord(intItemIndex)?.rule_grid || sprite?.meta?.rule_grid;
                if (ruleGrid && arrGrid_RoomFloor && arrGrid_RoomWall) {
                    return footprintBreaksRuleGrid(objSelection, ruleGrid, direction);
                }
                placementGrid = objSpriteCategories.wall.includes(intItemIndex)
                    ? arrGrid_RoomWall
                    : arrGrid_RoomFloor;
            }
        }
        const arrGrid_DiggableSlice = slice2D(placementGrid, objSelection.x0, objSelection.x1, objSelection.y0, objSelection.y1);
        const setGrid_DiggableSliceValues = new Set(arrGrid_DiggableSlice.flat())
        return (!setGrid_DiggableSliceValues.has(0)) ? false : true;
    } else {
        const arrGrid_CollisionSlice = slice2D(arrGrid_Collision, objSelection.x0, objSelection.x1, objSelection.y0, objSelection.y1);
        const setGrid_CollisionSliceValues = new Set(arrGrid_CollisionSlice.flat())
        return (setGrid_CollisionSliceValues.size === 1 && setGrid_CollisionSliceValues.has(0)) ? false : true;
    }
}

function getClickedCell(event) {

    const rect = objPIXIapp.canvas.getBoundingClientRect();

    let scaleX = objPIXIapp.screen.width / rect.width;
    let scaleY = objPIXIapp.screen.height / rect.height;

    let x = (event.clientX - rect.left) * scaleX / intMultiplierCanvas;
    let y = (event.clientY - rect.top) * scaleY / intMultiplierCanvas;

    let objCell = {
        x: Math.floor((x - objMistriaDataPlanner.offsetCanvas.x) / intGridCellSize),
        y: Math.floor((y - objMistriaDataPlanner.offsetCanvas.y) / intGridCellSize),
    }

    // do not allow out of bounds
    objCell = {
        x: Math.min(objCell.x, objGrid.x - 1),
        y: Math.min(objCell.y, objGrid.y - 1),
        eventX: x,
        eventY: y,
    }

    // console.log(objCell)

    return objCell;
}

function getHoveredCell(event) {
    if (!objPIXIapp?.canvas || !event) return null;
    const clientX = event.clientX ?? event.x;
    const clientY = event.clientY ?? event.y;
    const rect = objPIXIapp.canvas.getBoundingClientRect();
    const scaleX = objPIXIapp.screen.width / rect.width;
    const scaleY = objPIXIapp.screen.height / rect.height;
    const x = (clientX - rect.left) * scaleX / intMultiplierCanvas;
    const y = (clientY - rect.top) * scaleY / intMultiplierCanvas;
    return {
        x: Math.floor((x - objMistriaDataPlanner.offsetCanvas.x) / intGridCellSize),
        y: Math.floor((y - objMistriaDataPlanner.offsetCanvas.y) / intGridCellSize),
    };
}

function syncHoverCoordinates(cell) {
    const label = document.getElementById('hover_coordinates');
    if (!label) return;
    const enabled = objMistriaDataPlanner?.options?.has('mode_coordinates');
    const inside = enabled
        && cell
        && cell.x >= 0
        && cell.y >= 0
        && cell.x < objGrid.x
        && cell.y < objGrid.y;
    if (!inside) {
        label.textContent = '';
        label.hidden = true;
        return;
    }
    label.hidden = false;
    label.textContent = `${cell.x}, ${cell.y}`;
}

function generateTempSection(objSection = false, objCellCoord = false, bolHighlight = false) {
    const intCurrentlyDrawingSoil = objMistriaDataPlanner.options.has('mode_wet') ? objSoilIndex.wetSoil : objSoilIndex.soil;
    const bolGenerateSectionArrays = !objSelectionItems || bolIsDragging;
    let bolDraw = false;
    let objSize = {}
    let objSectionTemp = {};
    if (!objSection) {
        objSize = { x: 1, y: 1 };
    } else {
        objSize = {
            x: objSection.x1 - objSection.x0,
            y: objSection.y1 - objSection.y0
        };
    }
    objGridCombined.cursor_corner = Array.from({ length: objSize.y }, () => Array.from({ length: objSize.x }, () => ({})))

    // console.log(objCellCoord);
    if (strMode === 'drawing_mode') {
        bolDraw = true;
        // console.log(intCurrentlyDrawing, getSprite(intCurrentlyDrawing, [0, 0, 0, 0, 0, 0, 0, 0], strCurrentDirection, strCurrentColor))
        let arrSize = getSprite(intCurrentlyDrawing, [0, 0, 0, 0, 0, 0, 0, 0], strCurrentDirection, strCurrentColor).meta.size;

        if (itemUsesTreeFootprint(intCurrentlyDrawing)) {
            arrSize = [arrSize[0] * 3, arrSize[0] * 3];
        }

        for (let y = 0; y < objSize.y; y++) {
            for (let x = 0; x < objSize.x; x++) {
                if (y % arrSize[1] == 0 && x % arrSize[0] == 0) {
                    if (objSpriteCategories.fences.includes(intCurrentlyDrawing) || objSpriteCategories.counter.includes(intCurrentlyDrawing)) {
                        //draw fences and counters as border only 
                        const isEdge =
                            x === 0 ||
                            x === objSize.x - 1 ||
                            y === 0 ||
                            y === objSize.y - 1;
                        if (!isEdge) {
                            continue;
                        }
                    }

                    const sprite = getSprite(intCurrentlyDrawing);
                    sprite.alpha = 0.5;
                    sprite.position.set(x * intGridCellSize, y * intGridCellSize);
                    sprite.zIndex = getZindexbySpriteIndex(intCurrentlyDrawing, y, sprite);
                    objGridCombined.cursor_corner[y][x][intCurrentlyDrawing] = { 'sprite': sprite, 'direction': strCurrentDirection, 'color': strCurrentColor }

                    if (objSpriteCategories.crops.includes(intCurrentlyDrawing)) {
                        const spriteSoil = getSprite(objSoilIndex.soil, [0, 0, 0, 0, 0, 0, 0, 0]);
                        spriteSoil.alpha = 0.5;
                        spriteSoil.position.set(x * intGridCellSize, y * intGridCellSize);
                        spriteSoil.zIndex = getZindexbySpriteIndex(objSoilIndex.soil, y, spriteSoil);

                        objGridCombined.cursor_corner[y][x][objSoilIndex.soil] = { 'sprite': spriteSoil };

                        if (intCurrentlyDrawingSoil === objSoilIndex.wetSoil) {
                            const spriteSoilWet = getSprite(objSoilIndex.wetSoil, [0, 0, 0, 0, 0, 0, 0, 0]);
                            spriteSoilWet.alpha = 0.5;
                            spriteSoilWet.position.set(x * intGridCellSize, y * intGridCellSize);
                            spriteSoilWet.zIndex = getZindexbySpriteIndex(objSoilIndex.wetSoil, y, spriteSoilWet);

                            objGridCombined.cursor_corner[y][x][objSoilIndex.wetSoil] = { 'sprite': spriteSoilWet };
                        }
                    }

                    if (intCurrentlyDrawing === objSoilIndex.wetSoil) {
                        const spriteSoil = getSprite(objSoilIndex.soil, [0, 0, 0, 0, 0, 0, 0, 0]);
                        spriteSoil.alpha = 0.5;
                        spriteSoil.position.set(x * intGridCellSize, y * intGridCellSize);
                        spriteSoil.zIndex = getZindexbySpriteIndex(objSoilIndex.soil, y, spriteSoil);

                        objGridCombined.cursor_corner[y][x][objSoilIndex.soil] = { 'sprite': spriteSoil };
                    }
                }
            }
        }
    } else if (strMode === 'selection_mode' && objCellCoord) {
        let arrCoordsX = [];
        let arrCoordsY = [];

        const arrGrid_CoveredSlice2D = slice2D(objGridCombined.main_extend, objSection.x0, objSection.x1, objSection.y0, objSection.y1);

        const objAllSeenItems = arrGrid_CoveredSlice2D
            .flat()
            .reduce((acc, obj) => (
                Object.entries(obj).forEach(([k, { coord }]) => {
                    const key = coord.join(','); // "x,y"
                    if (strActiveLocation === 'farm' && arrDefaultElements.includes(key)) {
                        return;
                    }

                    acc[k] ??= []; //questionable chatgpt stuff

                    if (!acc[k].some(c => c.join(',') === key)) {
                        acc[k].push(coord);
                        arrCoordsX.push(coord[0])
                        arrCoordsY.push(coord[1])
                    }
                }),
                acc
            ), {});

        const singleCell = objSection.x0 === objSection.x1 && objSection.y0 === objSection.y1;
        if (singleCell) {
            omitUnderlyingRugs(objAllSeenItems);
        }
        preferPlacedChildren(objAllSeenItems, objSection);
        includeHostedChildren(objAllSeenItems);
        const floorItems = singleCell ? floorItemsUnder(objAllSeenItems) : {};
        arrCoordsX = [];
        arrCoordsY = [];
        Object.values(objAllSeenItems).forEach((coords) => {
            coords.forEach((coord) => {
                arrCoordsX.push(coord[0]);
                arrCoordsY.push(coord[1]);
            });
        });

        if (Object.keys(objAllSeenItems).length) {
            bolDraw = true;
            objSectionTemp = {
                x0: Math.min(...arrCoordsX),
                y0: Math.min(...arrCoordsY),
                x1: Math.max(...arrCoordsX),
                y1: Math.max(...arrCoordsY),
            }

            objSize = {
                x: objSectionTemp.x1 - objSectionTemp.x0 + 1,
                y: objSectionTemp.y1 - objSectionTemp.y0 + 1
            };

            objGridCombined.cursor_corner = Array.from({ length: objSize.y }, () => Array.from({ length: objSize.x }, () => ({})))

            if (bolGenerateSectionArrays) {
                objSelectionItems = {
                    'arrCoords': [],
                    'objItemCounts': objAllSeenItems,
                    'objFloorItems': floorItems,
                };
            }

            Object.keys(objAllSeenItems).forEach(function (strItemIndex) {
                const intItemIndex = parseInt(strItemIndex);
                if (bolGenerateSectionArrays) {
                    // objSelectionItems.objItemCounts[intItemIndex] = 0;
                }
                objAllSeenItems[intItemIndex].forEach(function (arrCoord) {

                    const objTempPosition = {
                        x: arrCoord[0] - objSectionTemp.x0,
                        y: arrCoord[1] - objSectionTemp.y0,
                    }

                    const placed = objGridCombined.main_corner[arrCoord[1]][arrCoord[0]][intItemIndex];
                    const strDirection = placed?.direction;
                    const strColor = placed?.color;
                    const bolInPlaceHighlight = !bolIsDraggingSection;

                    const sprite = bolInPlaceHighlight && placed?.sprite
                        ? placed.sprite
                        : getSprite(intItemIndex, [0, 0, 0, 0, 0, 0, 0, 0], strDirection, strColor);

                    if (bolGenerateSectionArrays) {

                        const arrSize = sprite.meta.size;

                        const objSectionCell = {
                            x0: objTempPosition.x + objSectionTemp.x0,
                            y0: objTempPosition.y + objSectionTemp.y0,
                            x1: objTempPosition.x + objSectionTemp.x0 + arrSize[0],
                            y1: objTempPosition.y + objSectionTemp.y0 + arrSize[1]
                        };
                        for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                            for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                objSelectionItems.arrCoords.push(JSON.stringify([x1, y1]))
                            }
                        }
                        const visual = visualCellsForItem(intItemIndex, arrCoord[0], arrCoord[1]);
                        for (let vy = visual.y0; vy <= visual.y1; vy++) {
                            for (let vx = visual.x0; vx <= visual.x1; vx++) {
                                const visualKey = JSON.stringify([vx, vy]);
                                if (!objSelectionItems.arrCoords.includes(visualKey)) {
                                    objSelectionItems.arrCoords.push(visualKey);
                                }
                            }
                        }
                        // objSelectionItems.objItemCounts[intItemIndex]++;
                    }
                    const outline = new PIXI.filters.OutlineFilter({
                        thickness: 2,
                        color: 0xffffff,
                        // knockout: true,
                    });

                    const overlay = new PIXI.filters.ColorOverlayFilter({
                        color: 0xffffff,
                        alpha: bolHighlight ? 0.7 : 0.5
                    });

                    if (bolHighlight) {
                        $('#canvas_wrapper').css('cursor', 'pointer');
                    } else {
                        $('#canvas_wrapper').css('cursor', '');
                    }

                    if (bolInPlaceHighlight && placed?.sprite) {
                        placed.sprite.filters = [overlay, outline];
                        arrHighlightSprites.push(placed.sprite);
                    } else {
                        sprite.alpha = 0.5;
                        sprite.filters = [outline];
                        const hosted = hostedSlotInSelection(intItemIndex, arrCoord[0], arrCoord[1], objAllSeenItems);
                        sprite.position.set(
                            objTempPosition.x * intGridCellSize + (hosted ? hosted.ox : 0),
                            objTempPosition.y * intGridCellSize + (hosted ? hosted.oy : 0),
                        );
                        sprite.zIndex = getZindexbySpriteIndex(intItemIndex, objTempPosition.y, sprite);
                        if (hosted) raiseAboveHost(sprite, hosted);
                        objGridCombined.cursor_corner[objTempPosition.y][objTempPosition.x][intItemIndex] = { 'sprite': sprite, 'direction': strDirection, 'color': strColor };
                        if (hosted) {
                            objGridCombined.cursor_corner[objTempPosition.y][objTempPosition.x][intItemIndex].hostOffset = [hosted.ox, hosted.oy];
                        }
                    }
                });
            });
        }
    }
    if (bolGenerateSectionArrays) {
        updateChecklist()
    }

    if (bolDraw && strMode === 'selection_mode' && !bolIsDraggingSection) {
    } else if (bolDraw) {
        drawPlanner(objSize, objTopCorner = { x: 0, y: 0 }, strGrid = 'cursor_corner', strContainer = 'cursor');

        if (strMode === 'selection_mode') {
            moveTempSection({ x: objSectionTemp.x0, y: objSectionTemp.y0 });

            // // draw square around drawn selection
            // let objRectangleCoord = objSection;
            // if (objSelectionSection) {
            //     objRectangleCoord = objSelectionSection;
            // }

            // if (
            //     objRectangleCoord.x1 - objRectangleCoord.x0 > 0 ||
            //     objRectangleCoord.y1 - objRectangleCoord.y0 > 0
            // ) {
            //     let elemSelection = new PIXI.Graphics();
            //     elemSelection.rect(0, 0, (objRectangleCoord.x1 - objRectangleCoord.x0 + 1) * intGridCellSize, (objRectangleCoord.y1 - objRectangleCoord.y0 + 1) * intGridCellSize);
            //     elemSelection.stroke({ color: `rgba(255, 174, 0, 0.8)`, width: 2, alignment: 1 });
            //     elemSelection.zIndex = 99;
            //     elemSelection.position.set(
            //         (objRectangleCoord.x0 - objSectionTemp.x0) * intGridCellSize,
            //         (objRectangleCoord.y0 - objSectionTemp.y0) * intGridCellSize
            //     );
            //     objContainers['cursor'].addChild(elemSelection);
            // }
        } else if (objCellCoord !== false) {
            moveTempSection(objCellCoord);
        }
    } else {
        objGridCombined.cursor_corner = false;
        objSelectionSection = false;
        objSelectionItems = false;
        $('#canvas_wrapper').css('cursor', '');
    }
}

function copyChecklist(objElem) {
    strText = arrChecklistItems.join('\n')

    var el = document.createElement('textarea');
    el.value = strText;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);

    $(objElem).addClass('copied').delay(3000).queue(function (next) {
        $(this).removeClass('copied');
    });
}

const RECENT_ITEMS_MAX = 10;

function recentItemKey(intItemIndex, strColor) {
    return `${intItemIndex}|${strColor || ''}`;
}

function getPlannerItemDisplay(intItemIndex, strColor = false) {
    const strItemKey = objKeyItemDict?.[intItemIndex]?.[0];
    if (!strItemKey) return null;

    let strName = objNameDict[strItemKey] || objItemsPlanner?.[strItemKey]?.name || objItemNames[strItemKey] || strItemKey;
    let strImage = null;

    if (strColor && objItemsPlanner?.[strItemKey]?.colors?.includes(strColor)) {
        strName = `${objItemsPlanner[strItemKey].name || strName} (${strColor})`;
        strImage = `../images/items/${strItemKey}_${strColor}_blueprint.png`;
    } else if (objSpriteCategories.building?.includes(intItemIndex)) {
        strImage = `../images/items/${strItemKey}_blueprint.png`;
    } else if (objItemsPlanner?.[strItemKey]?.img) {
        strImage = `../images/${objItemsPlanner[strItemKey].img}.png`;
    } else if (strItemKey in objItemNames) {
        strImage = `../images/items/${strItemKey}.png`;
    }

    return { strName, strImage };
}

function pushRecentItem(intItemIndex, strDirection = false, strColor = false) {
    if (intItemIndex === false || intItemIndex === null || typeof intItemIndex === 'undefined') return;
    if (!objKeyItemDict?.[intItemIndex]) return;

    objMistriaDataPlanner.recentItems ??= [];
    const key = recentItemKey(intItemIndex, strColor);
    objMistriaDataPlanner.recentItems = objMistriaDataPlanner.recentItems.filter(
        (item) => recentItemKey(item.index, item.color) !== key,
    );
    objMistriaDataPlanner.recentItems.unshift({
        index: intItemIndex,
        direction: strDirection || false,
        color: strColor || false,
    });
    objMistriaDataPlanner.recentItems = objMistriaDataPlanner.recentItems.slice(0, RECENT_ITEMS_MAX);
    saveDataPlanner();
    renderRecentItems();
}

function isPlannerItemAvailableHere(intItemIndex) {
    const category = getLocationConfig()?.category;
    const allowedFurniture = objSpriteCategories?.[category];
    const inFurniturePicker = Boolean(document.querySelector(
        `#tab_dropdown_furniture_categories .dropdown-item-drawable[data-key="${intItemIndex}"],`
        + `#tab_dropdown_furniture_sets .dropdown-item-drawable[data-key="${intItemIndex}"]`,
    ));
    if (inFurniturePicker && Array.isArray(allowedFurniture) && allowedFurniture.length) {
        return allowedFurniture.includes(intItemIndex);
    }

    if (isHouseOverview()) {
        if (objSpriteCategories.crops?.includes(intItemIndex)) return false;
        if (objSpriteCategories.building?.includes(intItemIndex)) return false;
        if (objSpriteCategories.trees?.includes(intItemIndex)) return false;
        if (objSpriteCategories.soil?.includes(intItemIndex)) return false;
    }

    return true;
}

function clearRecentItems() {
    if (!objMistriaDataPlanner?.recentItems?.length) return;
    objMistriaDataPlanner.recentItems = [];
    saveDataPlanner();
    renderRecentItems();
}

function renderRecentItems() {
    const $wrapper = $('#drawn_elements_recent');
    const $list = $wrapper.find('.drawn_elements_list');
    const recentItems = objMistriaDataPlanner?.recentItems || [];
    $list.empty();

    if (!recentItems.length) {
        $wrapper.hide();
        return;
    }

    recentItems.forEach((item) => {
        if (!isPlannerItemAvailableHere(item.index)) return;

        const display = getPlannerItemDisplay(item.index, item.color);
        if (!display) return;

        const bolActive = intCurrentlyDrawing === item.index
            && (strCurrentColor || false) === (item.color || false);
        const colorAttr = item.color ? ` data-color="${item.color}"` : '';
        const directionAttr = item.direction ? ` data-direction="${item.direction}"` : '';
        $list.append(`
            <div class="drawn_elements_item${bolActive ? ' active' : ''}" data-key="${item.index}"${colorAttr}${directionAttr}>
                ${display.strImage ? `<div class="icon"><img src="${display.strImage}"></div>` : ''}
                <span class="drawn_elements_name">${display.strName}</span>
            </div>`);
    });

    $wrapper.css('display', $list.children().length ? '' : 'none');
}

function updateChecklist() {

    // console.log('update')
    $('.drawn_element_container').not('#drawn_elements_recent').hide();
    $('#drawn_elements .copy_button').hide();
    renderRecentItems();

    arrChecklistItems = [];
    let objItemsForChecklist = {};
    let $elemChecklistWrapper = null;
    let bolShowCopyButton = true;
    if (strMode === 'selection_mode') {
        $elemChecklistWrapper = $('#drawn_elements_selected');
        if (objSelectionItems) {
            objItemsForChecklist = { ...objSelectionItems.objItemCounts };
            Object.entries(objSelectionItems.objFloorItems || {}).forEach(([itemIndex, coords]) => {
                objItemsForChecklist[itemIndex] = [...(objItemsForChecklist[itemIndex] || []), ...coords];
            });
        }
        if (!objSelectionSection) {
            bolShowCopyButton = false;
        }

        // console.log(objSelectionSection)
    } else {
        $elemChecklistWrapper = $('#drawn_elements_all')
        objItemsForChecklist = {};

        const layoutForChecklist = isHouseOverview()
            ? flattenOverviewSnapshot(arrVersions[intCurrentVersion].layout)
            : arrVersions[intCurrentVersion].layout;
        Object.keys(layoutForChecklist || {}).forEach(function (strDirection_Color) {
            Object.keys(layoutForChecklist[strDirection_Color] || {}).forEach(function (strItemIndex) {
                const intItemIndex = parseInt(strItemIndex);
                const coords = layoutForChecklist[strDirection_Color][intItemIndex];
                if (!Array.isArray(coords)) return;
                if (!(intItemIndex in objItemsForChecklist)) {
                    objItemsForChecklist[intItemIndex] = []
                }
                coords.forEach((arrCoord) => {
                    const key = arrCoord.join(','); // "x,y"
                    if (strActiveLocation === 'farm' && arrDefaultElements.includes(key)) {
                        return;
                    }
                    objItemsForChecklist[intItemIndex].push(arrCoord)
                });
                if (!objItemsForChecklist[intItemIndex].length) {
                    delete objItemsForChecklist[intItemIndex];
                }
            });
        });
    }

    $elemChecklistWrapper.css('display', '');
    let $elemChecklistList = $elemChecklistWrapper.find('.drawn_elements_list');
    $elemChecklistList.html('')

    if (Object.keys(objItemsForChecklist).length) {
        const arrChecklistRows = [];

        Object.keys(objItemsForChecklist).forEach(function (strItemIndex) {
            //filter out elements behind collisions and soil?

            const intItemIndex = parseInt(strItemIndex);
            let strItemKey = objKeyItemDict[intItemIndex][0];

            let strName;
            let strImage;
            let bolImage = false;

            if (objSpriteCategories.building.includes(intItemIndex)) {
                if (strItemKey in objBuild.objVariants) {
                    let objColors = {};

                    objItemsForChecklist[strItemIndex].forEach(function (arrCoords) {
                        if (bolIsDraggingSection) {
                            const strColor = 'all'
                            if (!(strColor in objColors)) {
                                objColors[strColor] = 0;
                            }
                            objColors[strColor] = objColors[strColor] + 1;
                        } else {
                            const strColor = objGridCombined.main_corner[arrCoords[1]][arrCoords[0]][intItemIndex]?.color
                            if (!(strColor in objColors)) {
                                objColors[strColor] = 0;
                            }
                            objColors[strColor] = objColors[strColor] + 1;
                        }
                    });

                    Object.keys(objColors).forEach(function (strColor) {
                        strName = `${objNameDict[strItemKey]} (${strColor})`;
                        const strSpriteKey = `${strItemKey}_${strColor}_blueprint`;

                        bolImage = true;
                        strImage = `../images/items/${strSpriteKey}.png`;
                        if (strColor == 'all') {
                            bolImage = false;
                        }

                        arrChecklistRows.push({
                            count: objColors[strColor],
                            strName,
                            bolImage,
                            strImage,
                        });
                    });
                } else {
                    strName = objNameDict[strItemKey];
                    const strSpriteKey = `${strItemKey}_blueprint`;

                    bolImage = true;
                    strImage = `../images/items/${strSpriteKey}.png`;

                    arrChecklistRows.push({
                        count: objItemsForChecklist[intItemIndex].length,
                        strName,
                        bolImage,
                        strImage,
                    });
                }
            } else {
                strName = objNameDict[strItemKey];
                if (strItemKey in objItemsPlanner) {
                    if (typeof objItemsPlanner[strItemKey].img !== 'undefined') {
                        bolImage = true;
                        strImage = `../images/${objItemsPlanner[strItemKey].img}.png`;
                    }
                } else if (strItemKey in objItemNames) {
                    bolImage = true;
                    strImage = `../images/items/${strItemKey}.png`;
                } else {
                    // console.log(1, strItemKey);
                    return;
                }

                arrChecklistRows.push({
                    count: objItemsForChecklist[intItemIndex].length,
                    strName,
                    bolImage,
                    strImage,
                });
            }
        });

        arrChecklistRows.sort(function (a, b) {
            return b.count - a.count || a.strName.localeCompare(b.strName);
        });

        arrChecklistRows.forEach(function (row) {
            $elemChecklistList.append(`
                <div class="drawn_elements_item">
                    ${row.bolImage ? '<div class="icon"><img src="' + row.strImage + '"></div>' : ''}
                    <span class="drawn_elements_name">${row.strName}:</span>
                    <div class="drawn_elements_count">${row.count}</div>
                </div>`);
            arrChecklistItems.push(`${row.strName}: ${row.count}`);
        });
    } else {
        $elemChecklistList.append(`
            <div class="drawn_elements_item">
               <span class="drawn_elements_name">none</span>
            </div>`);
        bolShowCopyButton = false;
    }

    if (bolShowCopyButton) {
        $('#drawn_elements .copy_button').css('display', '');
    }
}
function getSectionLocation(objCellCoord) {

    let arrSeenItems = [...new Set(objGridCombined.cursor_corner.flat().flat().flatMap(obj => Object.keys(obj)).map(strIndex => parseInt(strIndex)))]
    const arrSeenCrops = getCommonElements(arrSeenItems, objSpriteCategories.crops);
    const arrSeenGround = getCommonElements(arrSeenItems, objSpriteCategories.soil);
    const arrSeenTwos = getCommonElements(arrSeenItems, objSpriteCategories.on_twos_only);
    let arrTwos = [...arrSeenGround, ...arrSeenCrops, ...arrSeenTwos];
    const bolForceTwosOnly = (arrTwos.length) ? true : false;
    let [objPosition, arrSize] = getTopLeftCornerItem(
        bolIsDragging ? objStartCellCoord : objCellCoord,
        bolForceTwosOnly && !bolIsDraggingSection,
    );

    if (bolIsDragging) {
        if (objStartCellCoord.x > objCellCoord.x) {
            let maxX = 0;
            objGridCombined.cursor_corner.forEach((row) => {
                row.forEach((cell, x) => {
                    if (Object.keys(cell).length) maxX = Math.max(maxX, x);
                });
            });
            objPosition.x -= maxX;
        }

        if (objStartCellCoord.y > objCellCoord.y) {
            let maxY = 0;
            objGridCombined.cursor_corner.forEach((row, y) => {
                if (row.some((cell) => Object.keys(cell).length)) maxY = Math.max(maxY, y);
            });
            objPosition.y -= maxY;
        }

        if (bolForceTwosOnly && !bolIsDraggingSection) {
            objPosition = {
                x: objPosition.x - (objPosition.x % 2),
                y: objPosition.y - (objPosition.y % 2)
            };
        }
    }

    if (bolIsDraggingSection && bolForceTwosOnly && objStartCellCoord) {
        const originX = objStartCellCoord.x + objDraggingSectionOffset.x;
        const originY = objStartCellCoord.y + objDraggingSectionOffset.y;
        objPosition = {
            x: snapToOriginParity(objPosition.x, originX),
            y: snapToOriginParity(objPosition.y, originY),
        };
    }

    return [objPosition, arrSize];
}
function testValidate() {
    if (objContainers['ee'] !== null) {
        const intSpritesDrawn = objContainers['ee'].children.length
            + (objContainers.farmScenery?.children.length || 0);
        const intSpritesGrid = objGridCombined.main_corner.flat().flat().flatMap(obj => Object.keys(obj)).length;
        console.log('all sprites accessable', intSpritesDrawn == intSpritesGrid ? true : false)
    }
}

function destroyPlannerItemContainers() {
    ['ee', 'farmScenery'].forEach((key) => {
        const container = objContainers[key];
        if (container?.parent) container.parent.removeChild(container);
        if (container) container.destroy();
        objContainers[key] = null;
    });
}

function placeTempSection(objCellCoord, bolClearTemp = true) {
    bolChildHostsDirty = true;
    let [objPosition, arrSize] = getSectionLocation(objCellCoord);
    const slot = drawingSlotAt(objCellCoord.x, objCellCoord.y);
    if (slot) objPosition = { x: slot.x, y: slot.y };

    const objSize = {
        x: objGridCombined.cursor_corner[0].length,
        y: objGridCombined.cursor_corner.length
    }

    let bolHasChanged = false;
    const placedOnHost = [];

    for (let y = 0; y < objSize.y; y++) {
        for (let x = 0; x < objSize.x; x++) {

            const objRealPosition = {
                x: objPosition.x + x,
                y: objPosition.y + y,
            }

            const objCell = objGridCombined.cursor_corner[y][x];

            Object.keys(objCell).forEach(function (strItemIndex) {
                const intItemIndex = parseInt(strItemIndex);
                const objSectionCell = {
                    x0: objRealPosition.x,
                    y0: objRealPosition.y,
                    x1: objRealPosition.x + arrSize[0],
                    y1: objRealPosition.y + arrSize[1]
                };

                if (!('coll' in objCell[intItemIndex])) {

                    const strDirection = objCell[intItemIndex]?.direction;
                    const strColor = objCell[intItemIndex]?.color;

                    bolHasChanged = true;

                    const sprite = getSprite(intItemIndex, [0, 0, 0, 0, 0, 0, 0, 0], strDirection, strColor);

                    // sprite.eventMode = 'static';
                    // sprite.on('pointerover', () => {
                    //     highlightSection({ x0: objRealPosition.x1, x1: objRealPosition.x, y0: objRealPosition.y1, y1: objRealPosition.y })
                    // });
                    // sprite.on('pointerleave', () => {
                    //     highlightSection({ x0: objRealPosition.x1, x1: objRealPosition.x, y0: objRealPosition.y1, y1: objRealPosition.y }, true)
                    // });

                    const arrSize = sprite.meta.size;
                    sprite.position.set(objRealPosition.x * intGridCellSize, objRealPosition.y * intGridCellSize);
                    sprite.zIndex = getZindexbySpriteIndex(intItemIndex, objRealPosition.y, sprite, objRealPosition.x);
                    applyPlannerItemPosition(sprite, intItemIndex, objRealPosition.x, objRealPosition.y);

                    //if placing soil, destroy other soil types
                    if (objSpriteCategories.soil.includes(intItemIndex)) {

                        const objSectionCellTemp = { x0: objRealPosition.x, y0: objRealPosition.y, x1: objRealPosition.x + arrSize[0], y1: objRealPosition.y + arrSize[1] };

                        let arrRemoveTiles = [];

                        //if placing soil, remove grass and ext
                        if ([objSoilIndex.soil, objSoilIndex.wetSoil].includes(intItemIndex)) {
                            arrRemoveTiles = [objSoilIndex.grass, objSoilIndex.exterior];

                            //if placing soil, remove wet soil
                            if (intItemIndex == objSoilIndex.soil) {
                                arrRemoveTiles.push(objSoilIndex.wetSoil);
                            }
                        }

                        //if placing grass, remove soil and ext
                        if (intItemIndex == objSoilIndex.grass) {
                            arrRemoveTiles = [objSoilIndex.exterior, objSoilIndex.soil, objSoilIndex.wetSoil];
                        }

                        //if placing ext, remove soil and grass
                        if (intItemIndex == objSoilIndex.exterior) {
                            arrRemoveTiles = [objSoilIndex.grass, objSoilIndex.soil, objSoilIndex.wetSoil];
                        }

                        clearSection(objSectionCellTemp, arrRemoveTiles)
                    }

                    //remove previous sprite if exists
                    if (intItemIndex in objGridCombined.main_corner[objRealPosition.y][objRealPosition.x] && 'sprite' in objGridCombined.main_corner[objRealPosition.y][objRealPosition.x][intItemIndex]) {
                        const spritePrev = objGridCombined.main_corner[objRealPosition.y][objRealPosition.x][intItemIndex].sprite;
                        if (spritePrev.parent !== null) {
                            spritePrev.parent.removeChild(spritePrev);
                        }
                    }

                    if (intItemIndex === objSoilIndex.grass) {
                        return;
                    }

                    objGridCombined.main_corner[objRealPosition.y][objRealPosition.x][intItemIndex] = { 'sprite': sprite, 'direction': strDirection, 'color': strColor };
                    bolChildHostsDirty = true;
                    placedOnHost.push({ sprite, intItemIndex, x: objRealPosition.x, y: objRealPosition.y });

                    if (itemUsesTreeFootprint(intItemIndex)) {
                        const intTreeSize = arrSize[0] * 3;
                        const objSectionCell = {
                            x0: objRealPosition.x - arrSize[0],
                            y0: objRealPosition.y - arrSize[0],
                            x1: objRealPosition.x - arrSize[0] + intTreeSize,
                            y1: objRealPosition.y - arrSize[0] + intTreeSize,
                        }

                        const edge = objSectionCell.x1 - objSectionCell.x0;
                        const k = arrSize[0];

                        for (var y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
                            for (var x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                                const localX = x1 - objSectionCell.x0;
                                const localY = y1 - objSectionCell.y0;

                                const inCorner =
                                    (localY < k && localX < k) ||
                                    (localY < k && localX >= edge - k) ||
                                    (localY >= edge - k && localX < k) ||
                                    (localY >= edge - k && localX >= edge - k);

                                if (inCorner) {
                                    continue;
                                }

                                objGridCombined.main_extend[y1][x1][intItemIndex] = { 'coord': [objRealPosition.x, objRealPosition.y] };
                            }
                        }
                    } else {
                        for (var y1 = objSectionCell.y0; y1 < objSectionCell.y0 + arrSize[1]; y1++) {
                            for (var x1 = objSectionCell.x0; x1 < objSectionCell.x0 + arrSize[0]; x1++) {
                                objGridCombined.main_extend[y1][x1][intItemIndex] = { 'coord': [objRealPosition.x, objRealPosition.y] };
                            }
                        }
                    }
                }
            });
        }
    }

    if (placedOnHost.length) {
        bolChildHostsDirty = true;
        placedOnHost.forEach(({ sprite, intItemIndex, x, y }) => {
            sprite.zIndex = getZindexbySpriteIndex(intItemIndex, y, sprite, x);
            applyPlannerItemPosition(sprite, intItemIndex, x, y);
        });
    }

    if (bolHasChanged) {
        const objSection = {
            x0: objPosition.x,
            y0: objPosition.y,
            x1: objPosition.x + objSize.x,
            y1: objPosition.y + objSize.y,
        }
        const region = recalculateNeigborSprites(objSection);
        drawPlannerRegion(region, 'ee', true);
        saveDataPlanner(true, false, bolMoveHistoryOpen);
        bolMoveHistoryOpen = false;
        updateChecklist();
    }

    if (bolClearTemp) {
        clearTempSection();
    }

    if (strMode === 'drawing_mode') {
        generateTempSection();
        moveTempSection(objCellCoord);
    }
}
function clearHighlightFilters() {
    arrHighlightSprites.forEach((sprite) => {
        if (sprite && !sprite.destroyed) sprite.filters = null;
    });
    arrHighlightSprites = [];
}

function clearTempSection() {
    clearHighlightFilters();
    objGridCombined.cursor_corner = false;
    objCursorFootprintGraphics = null;

    //destroy previously drawn elements
    if (objContainers['cursor'] !== null) {
        objContainer_Wrapper.removeChild(objContainers['cursor']);
        objContainers['cursor'].destroy();
        objContainers['cursor'] = null
    }
    if (objMistriaDataPlanner.options.has('mode_sprinkler')) drawSprinklerRadius();
}

function moveTempSection(objCellCoord) {
    if (objGridCombined.cursor_corner === false) {
        return;
    }
    if (strMode === 'drawing_mode' || bolIsDraggingSection) {
        const shift = drawingHostShift(objCellCoord);
        const objPosition = shift
            ? { x: shift.x, y: shift.y }
            : getSectionLocation(objCellCoord)[0];
        objContainers['cursor'].position.set(objPosition.x * intGridCellSize, objPosition.y * intGridCellSize);
        updateTempCollisions(objPosition);
        placeCursorItemSprites(shift);
        drawCursorFootprints();
        if (objMistriaDataPlanner.options.has('mode_sprinkler')) drawSprinklerRadius();
    } else {
        objContainers['cursor'].position.set(objCellCoord.x * intGridCellSize, objCellCoord.y * intGridCellSize);
        if (objMistriaDataPlanner.options.has('mode_sprinkler')) drawSprinklerRadius();
    }
}

function addFootprintBorder(graphics, x, y, width, height, color) {
    const t = 2;
    graphics
        .rect(x + t, y, width - t * 2, t)
        .rect(x + t, y + height - t, width - t * 2, t)
        .rect(x, y + t, t, height - t * 2)
        .rect(x + width - t, y + t, t, height - t * 2);
    if (width >= t * 5 && height >= t * 5) {
        graphics
            .rect(x + t, y + t, t, t)
            .rect(x + width - t * 2, y + t, t, t)
            .rect(x + t, y + height - t * 2, t, t)
            .rect(x + width - t * 2, y + height - t * 2, t, t);
    }
    graphics.fill({ color, alpha: 0.95 });
}

function drawCursorFootprints() {
    if (objCursorFootprintGraphics?.parent) {
        objCursorFootprintGraphics.parent.removeChild(objCursorFootprintGraphics);
        objCursorFootprintGraphics.destroy();
    }
    objCursorFootprintGraphics = null;

    if (objContainers.cursor === null || objGridCombined.cursor_corner === false) return;

    const graphics = new PIXI.Graphics();
    for (let y = 0; y < objGridCombined.cursor_corner.length; y++) {
        for (let x = 0; x < objGridCombined.cursor_corner[y].length; x++) {
            const cell = objGridCombined.cursor_corner[y][x];
            Object.keys(cell).forEach((strItemIndex) => {
                const intItemIndex = parseInt(strItemIndex);
                const item = cell[intItemIndex];
                const arrSize = item.sprite.meta.size;
                let footprint = {
                    x,
                    y,
                    width: arrSize[0],
                    height: arrSize[1],
                };

                if (itemUsesTreeFootprint(intItemIndex)) {
                    footprint = {
                        x: x - arrSize[0],
                        y: y - arrSize[0],
                        width: arrSize[0] * 3,
                        height: arrSize[0] * 3,
                    };
                }

                addFootprintBorder(
                    graphics,
                    footprint.x * intGridCellSize,
                    footprint.y * intGridCellSize,
                    footprint.width * intGridCellSize,
                    footprint.height * intGridCellSize,
                    item.coll ? 0xff3b30 : 0x46d369
                );
            });
        }
    }

    graphics.zIndex = 1000;
    objContainers.cursor.addChild(graphics);
    objCursorFootprintGraphics = graphics;
}

function getMaxZindexInCell(arrItems) {
    if (!arrItems.length) {
        return 0;
    }
    const lookup = {};

    for (const z in objZindex_Items) {
        for (const el of objZindex_Items[z]) {
            lookup[el] = Number(z);
        }
    }

    return Math.max(...arrItems.map(el => lookup[el] ?? 99));
}

const mapFurnitureItemCache = new Map();
const mapRugItemCache = new Map();

function isGameFurnitureItem(intItemIndex) {
    if (!mapFurnitureItemCache.has(intItemIndex)) {
        const meta = getSprite(intItemIndex)?.meta || {};
        mapFurnitureItemCache.set(
            intItemIndex,
            Object.prototype.hasOwnProperty.call(meta, 'rug')
            && Array.isArray(meta.placeable_locations)
        );
    }
    return mapFurnitureItemCache.get(intItemIndex);
}

function isRugItem(intItemIndex, sprite = null) {
    if (!mapRugItemCache.has(intItemIndex)) {
        const meta = sprite?.meta || getSprite(intItemIndex)?.meta || {};
        mapRugItemCache.set(
            intItemIndex,
            objSpriteCategories.rug.includes(intItemIndex) || !!meta.rug
        );
    }
    return mapRugItemCache.get(intItemIndex);
}

function isBuildingItem(intItemIndex) {
    return objSpriteCategories.building.includes(intItemIndex);
}

function itemUsesTreeFootprint(intItemIndex) {
    if (!objSpriteCategories.trees.includes(intItemIndex)) return false;
    const key = objKeyItemDict?.[intItemIndex]?.[0] || '';
    return !String(key).startsWith('stump_');
}

function migrateStumpCoordinates(data) {
    if (!data || data.stumpFootprintMigrated || !objKeyItemDict) return false;
    const stumpIds = new Set(
        Object.entries(objKeyItemDict)
            .filter(([, names]) => String(names?.[0] || '').startsWith('stump_'))
            .map(([id]) => String(id))
    );
    Object.values(data.layout || {}).forEach((slot) => {
        if (!slot || typeof slot !== 'object') return;
        Object.values(slot).forEach((location) => {
            if (!location || typeof location !== 'object') return;
            Object.values(location).forEach((groups) => {
                if (!groups || typeof groups !== 'object' || Array.isArray(groups)) return;
                Object.entries(groups).forEach(([itemIndex, coords]) => {
                    if (!stumpIds.has(String(itemIndex)) || !Array.isArray(coords)) return;
                    coords.forEach((coord) => {
                        if (Array.isArray(coord) && coord.length >= 2) {
                            coord[0] -= 2;
                            coord[1] -= 2;
                        }
                    });
                });
            });
        });
    });
    data.stumpFootprintMigrated = true;
    return true;
}

function updateTempCollisions(objPosition = false) {
    const objSize = {
        x: objGridCombined.cursor_corner[0].length,
        y: objGridCombined.cursor_corner.length
    }
    let bolHasChanged = false;

    for (let y = 0; y < objSize.y; y++) {
        for (let x = 0; x < objSize.x; x++) {

            const objRealPosition = {
                x: objPosition.x + x,
                y: objPosition.y + y,
            }

            const objCell = objGridCombined.cursor_corner[y][x];

            let intMaxZindexTemp = getMaxZindexInCell(Object.keys(objCell));

            Object.keys(objCell).forEach(function (strItemIndex) {
                const intItemIndex = parseInt(strItemIndex);
                const strDirection = objGridCombined.cursor_corner[y][x][intItemIndex]?.direction
                const strColor = objGridCombined.cursor_corner[y][x][intItemIndex]?.color
                let sprite = objCell[intItemIndex].sprite;
                const arrSize = sprite.meta.size;

                let objItemArea = {
                    x0: objRealPosition.x,
                    y0: objRealPosition.y,
                    x1: objRealPosition.x + arrSize[0] - 1,
                    y1: objRealPosition.y + arrSize[1] - 1
                }
                if (itemUsesTreeFootprint(intItemIndex)) {
                    const intTreeSize = arrSize[0] * 3;
                    objItemArea = {
                        x0: objRealPosition.x - arrSize[0],
                        x1: objRealPosition.x - arrSize[0] + intTreeSize - 1,
                        y0: objRealPosition.y - arrSize[0],
                        y1: objRealPosition.y - arrSize[0] + intTreeSize - 1,
                    }
                }

                let bolHitsElement = false;
                if (objSpriteCategories.bridge.includes(intItemIndex)) {

                    if (!canPlaceBridge(objItemArea)) {
                        //bridge can not be placed
                        bolHitsElement = true;
                    }

                } else if (checkTileHasCollision(objItemArea, true, intItemIndex, strDirection, sprite)) {
                    //hits predefined untouchable cells
                    bolHitsElement = true;

                } else if (objRealPosition.x + arrSize[0] > objGrid.x || objRealPosition.y + arrSize[1] > objGrid.y) {
                    //goes out of bounds
                    bolHitsElement = true;
                } else {
                    const arrGrid_CoveredSlice2D = slice2D(objGridCombined.main_extend, objItemArea.x0, objItemArea.x1, objItemArea.y0, objItemArea.y1);
                    let setGrid_CoveredSliceValues = new Set(arrGrid_CoveredSlice2D.flat().flat().flatMap(obj => Object.keys(obj)).map(strIndex => parseInt(strIndex)))
                    const hostItem = hostUnderPlacement(objRealPosition.x, objRealPosition.y, intItemIndex);
                    const arrCoveredItems = [...setGrid_CoveredSliceValues].filter((existingItemIndex) => existingItemIndex !== hostItem);
                    let arrGrid_Crops = arrCoveredItems.filter((existingItemIndex) => (objSpriteCategories.crops.includes(existingItemIndex)));
                    const bolIsRug = isRugItem(intItemIndex, sprite);
                    const hasCoveredRug = arrCoveredItems.some((existingItemIndex) => isRugItem(existingItemIndex));

                    let intMaxZindex = getMaxZindexInCell(
                        arrCoveredItems.filter((existingItemIndex) => !isRugItem(existingItemIndex))
                    );

                    //soil can be under anything, but if there are crops, it must be tilled soil
                    if (objSpriteCategories.soil.includes(intItemIndex)) {
                        if ([objSoilIndex.exterior, objSoilIndex.grass].includes(intItemIndex) && arrGrid_Crops.length) {
                            bolHitsElement = true;
                        }
                    } else if (bolIsRug) {
                        bolHitsElement = arrCoveredItems.some((existingItemIndex) => {
                            if (objSpriteCategories.soil.includes(existingItemIndex)) return false;
                            if (isRugItem(existingItemIndex)) return true;
                            if (isBuildingItem(existingItemIndex)) return true;
                            return !isGameFurnitureItem(existingItemIndex);
                        });
                    } else if (hasCoveredRug && !isGameFurnitureItem(intItemIndex)) {
                        bolHitsElement = true;
                    } else if (arrGrid_Crops.length) {
                        //nothing can be placed on crops
                        bolHitsElement = true;
                    } else if (intMaxZindexTemp <= intMaxZindex) {
                        bolHitsElement = true;
                    }

                    if (
                        hostItem !== null
                        && !bolIsRug
                        && !objSpriteCategories.soil.includes(intItemIndex)
                        && !footprintOnHostSlots(objRealPosition.x, objRealPosition.y, arrSize, hostItem)
                    ) {
                        bolHitsElement = true;
                    }
                }

                if (bolHitsElement && !('coll' in objCell[intItemIndex]) ||
                    !bolHitsElement && ('coll' in objCell[intItemIndex])) {
                    bolHasChanged = true;

                    if (bolHitsElement) {
                        const overlay = new PIXI.filters.ColorOverlayFilter({
                            color: 0xff0000,
                            alpha: 1
                        });
                        // Apply it to the sprite
                        sprite.filters = [overlay];
                    } else {
                        sprite.filters = [];
                    }
                    if (strMode === 'drawing_mode' || bolIsDraggingSection) {
                        sprite.alpha = 0.5;
                    }

                    const arrHostOffset = objCell[intItemIndex].hostOffset;
                    objGridCombined.cursor_corner[y][x][intItemIndex] = { 'sprite': sprite, 'direction': strDirection, 'color': strColor };
                    if (arrHostOffset) {
                        objGridCombined.cursor_corner[y][x][intItemIndex].hostOffset = arrHostOffset;
                    }
                    if (bolHitsElement) {
                        objGridCombined.cursor_corner[y][x][intItemIndex].coll = true;
                    }
                }
            });
        }
    }

    if (bolHasChanged) {
        drawPlanner(objSize, objTopCorner = { x: 0, y: 0 }, strGrid = 'cursor_corner', strContainer = 'cursor');
    }
}

function checkDropdownVisibility(searchDiv) {
    // $('#page').removeClass('completed'); //no items found instead of competed
    //potentionally add class to force open
    $('#page .dropdown > .dropdown-section .dropdown-section').css('display', '');
    $('#page .dropdown > .dropdown-section').css('display', '');

    $(searchDiv).parent().parent().find('#page .dropdown > .dropdown-section .dropdown-section').each(function () {
        if (!$(this).find('.dropdown-item:visible').length) {
            $(this).hide();
        }
    });

    $(searchDiv).parent().parent().find('#page .dropdown > .dropdown-section').each(function () {
        if (!$(this).find('.dropdown-section:visible').length) {
            $(this).hide();
        }
    });
}

function createTipDirection(intItemIndex) {

    let strTipHTML = $(`
        <div id="tip_drawable_${intItemIndex}" class="tip_wrap">
            <div class="tip">
                <div class="direction_icons">
                    ${objSpriteCategories.east.includes(intItemIndex) ? `<div class="direction_icon dropdown-item-drawable" data-key="${intItemIndex}" data-direction="east"></div>` : ''}
                    ${objSpriteCategories.north.includes(intItemIndex) ? `<div class="direction_icon dropdown-item-drawable" data-key="${intItemIndex}" data-direction="north"></div>` : ''}
                    ${objSpriteCategories.west.includes(intItemIndex) ? `<div class="direction_icon dropdown-item-drawable" data-key="${intItemIndex}" data-direction="west"></div>` : ''}
                    ${objSpriteCategories.south.includes(intItemIndex) ? `<div class="direction_icon dropdown-item-drawable" data-key="${intItemIndex}" data-direction="south"></div>` : ''}
                </div>
            </div>
        </div>`);

    let $objTip = $(strTipHTML);

    return $objTip.prop('outerHTML');
}

function addSurfaceTab(kind, label, icon) {
    const wrapper = $('<div>', { class: 'dropdown_wrap surface_tab', id: `tab_dropdown_${kind}` });
    wrapper.append(`
        <div class="tab button_item dropdown_button">
            <div class="icon">
                <img src="../images/${icon}">
            </div>
            <span class="dropdown-section-name">${label}</span>
        </div>
    `);

    const menu = $('<div>', { class: 'dropdown' });
    Object.entries(objRoomPlanner.surfaces[kind])
        .sort(([, a], [, b]) => a.label.localeCompare(b.label))
        .forEach(([itemKey, surface]) => {
            const item = $('<div>', { class: 'dropdown-item', 'data-value': itemKey });
            item.append(
                $('<div>', { class: 'icon' })
                    .append($('<img>', { src: `../images/items/${itemKey}.png`, alt: '' })),
            );
            item.append($('<span>', { class: 'dropdown-section-name', text: surface.label }));
            menu.append(item);
        });
    menu.on('click', '.dropdown-item', function () {
        setSurfaceBrush(kind, $(this).attr('data-value'));
    });
    menu.on('transitionend', function () {
        syncSurfaceCursorIcon();
    });

    wrapper.append(menu);
    $('#tabs').append(wrapper);
}

function initializeLocationControls() {
    addSurfaceTab('flooring', 'Floors', 'furniture_categories/2.png');
    addSurfaceTab('wallpaper', 'Walls', 'furniture_categories/3.png');

    $('body').append($('<img>', { id: 'surface_cursor_icon', alt: '' }));
    $(document).on('pointermove', function (e) {
        const objEvent = e.originalEvent;
        objPagePointer = objEvent.pointerType === 'touch' ? null : { x: objEvent.clientX, y: objEvent.clientY };
        if (objSurfaceBrush) syncSurfaceCursorIcon();
    });
    $(document.documentElement).on('pointerleave', function () {
        objPagePointer = null;
        syncSurfaceCursorIcon();
    });

    $('#greenhouse_style').on('change', function () {
        changeGreenhouseStyle(this.value);
    });

    $('#greenhouse_style').val(objMistriaDataPlanner.locations[strActiveLocation]?.greenhouseStyle);
    syncLocationSwitch();
    filterPlannerItems();
}

async function loadMenuItems(promiseMenuJson) {

    let bolScrolled = false;
    let intPrevScrollPos = 0;

    $('.tab_content').on('scroll', function () {
        bolScrolled = true;
    })

    setInterval(function () {
        if (bolScrolled) {
            bolScrolled = false;
            var intCurrentScrollPos = $('.tab_content:visible').scrollTop();
            if (intPrevScrollPos < intCurrentScrollPos && intCurrentScrollPos > 500) {
                if (intCurrentScrollPos - intPrevScrollPos > 30) {
                    $('#header').addClass('hidden');
                }
            } else {
                $('#header').removeClass('hidden');
            }
            intPrevScrollPos = intCurrentScrollPos;
        }
    }, 150);
    $('#side_menu #title .version').text(`v${objBuild.version}`);
    $('#cancel_search').on('click', function (e) {
        $('#search_items').val('');
        $('#search_items').trigger('keyup');
    });

    $('.search_items').on('keyup', function () {
        //remove value fron any other inputs
        $('#page').removeHighlight();
        $('.hide_search').removeClass('hide_search');
        $('#page .dropdown').removeClass('searching');
        $('#page #search_items_wrapper').removeClass('searching');

        const value = $(this).val().toLowerCase();

        if (value !== '') {
            $(this).parent().parent().find('.dropdown').addClass('searching');
            $(this).closest('#search_items_wrapper').addClass('searching');
            const keywords = value.split('+').map(s => s.trim()).filter(Boolean);

            $(this).parent().parent().find('.dropdown-item').filter(function () {
                const text = $(this).text().trim().toLowerCase();
                const matchesAll = keywords.some(word => text.includes(word));

                if (matchesAll) {
                    $(this).removeClass('hide_search');
                } else {
                    $(this).addClass('hide_search');
                }
            });

            keywords.forEach(word => {
                $(this).parent().parent().find('.dropdown > .dropdown-section ').highlight(word);
            });

        }

        $(this).parent().parent().find('.dropdown > .dropdown-section .dropdown-section').each(function () {
            if (value !== '') {
                if ($(this).find('.dropdown-section-item').html().includes('highlight')) {
                    $(this).find('.dropdown-item').removeClass('hide_search');
                }
            }
            $(this).hide()
        });

        $(this).parent().parent().find('.dropdown > .dropdown-section').each(function () {
            if (value !== '') {
                if ($(this).find('.dropdown-section-item').html().includes('highlight')) {
                    $(this).find('.dropdown-item').removeClass('hide_search');
                }
            }

            if (!$(this).find('.dropdown-item:not(.spoiler_placeholder):visible').length) {
                $(this).hide()
            }
        });

        checkDropdownVisibility(this);
    });

    objMistriaData.options.forEach(key => {
        $(`#${key}`).prop('checked', true);
        $('#page').addClass(key);
    })

    $(`.tab[data-tab="${strMode}"]`).addClass('active');
    if (strMode == 'dragging_mode') {
        $('#page').addClass('dragging_mode');
    } else {
        $('#page').removeClass('dragging_mode');
    }


    var arrModes = ['mode_dark', 'mode_name', 'mode_gift', 'mode_collapse', 'mode_chbexpand', 'mode_spoilers', 'mode_lategame', 'mode_mini', 'mode_disable_tooltip', 'mode_mini_tooltip'];
    arrModes.forEach(function (strMode) {
        $(`#${strMode}`).prop('checked', false);
        $(`#${strMode}`).change(function () {
            let bolChecked = $(this).is(':checked');
            if (bolChecked) {
                $('#page').addClass(strMode);
                objMistriaData.options.add(strMode);
            } else {
                $('#page').removeClass(strMode);
                objMistriaData.options.delete(strMode);
            }
            saveData();
        });
    })

    objMistriaData.options.forEach(key => {
        $(`#${key}`).prop('checked', true);
        $('#page').addClass(key);
    })
    syncAtmosphereDropdown();


    arrModes = ['mode_grid', 'mode_collision', 'mode_sprinkler', 'mode_coordinates', 'mode_night', 'mode_soil', 'mode_wet', 'mode_offseason', 'mode_treefruit', 'mode_byset', 'mode_repaired_statue']
    arrModes.forEach(function (strMode) {
        $(`#${strMode}`).prop('checked', false);
        $(`#${strMode}`).change(function () {
            let bolChecked = $(this).is(':checked');
            if (bolChecked) {
                $('#page').addClass(strMode);
                objMistriaDataPlanner.options.add(strMode);
            } else {
                $('#page').removeClass(strMode);
                objMistriaDataPlanner.options.delete(strMode);
            }
            saveDataPlanner();

            if (strMode === 'mode_grid') {
                drawGrid();
            }
            if (strMode === 'mode_coordinates') {
                const pointer = objPagePointer && objPIXIapp?.canvas
                    && document.elementFromPoint(objPagePointer.x, objPagePointer.y) === objPIXIapp.canvas
                    ? objPagePointer
                    : null;
                syncHoverCoordinates(pointer ? getHoveredCell(pointer) : null);
            }
            if (strMode === 'mode_collision') {
                drawCollision();
            }
            if (strMode === 'mode_sprinkler') {
                drawSprinklerRadius();
            }
            if (strMode === 'mode_night') {
                drawNightLighting();
            }
            if (strMode === 'mode_offseason' || strMode === 'mode_treefruit') {
                changeSeasonInGrids(true);
            }
            if (strMode === 'mode_repaired_statue' && strActiveLocation === 'farm') {
                restoreFarmGeneratedSprites();
            }
        });
    })
    objMistriaDataPlanner.options.forEach(key => {
        $(`#${key}`).prop('checked', true);
        $('#page').addClass(key);
    })
    $('#mode_show_floor_labels').prop('checked', !objMistriaDataPlanner.options.has('mode_hide_floor_labels'));
    $('#mode_show_floor_labels').change(function () {
        if ($(this).is(':checked')) {
            objMistriaDataPlanner.options.delete('mode_hide_floor_labels');
        } else {
            objMistriaDataPlanner.options.add('mode_hide_floor_labels');
        }
        saveDataPlanner();
        syncOverviewFloorLabels();
    });

    $('.dropdown-item.season').removeClass('selected');
    $(`.dropdown-item.season[data-value="${objMistriaDataPlanner.season}"]`).addClass('selected');

    $('.dropdown-item.house_upgrade').removeClass('selected');
    $(`.dropdown-item.house_upgrade[data-value="${objMistriaDataPlanner.house_upgrade}"]`).addClass('selected');
    $('.dropdown-item.farmhouse_design').removeClass('selected');
    $(`.dropdown-item.farmhouse_design[data-value="${getSelectedFarmhouseDesign()}"]`).addClass('selected');
    syncFarmhouseDesignPicker();

    let objTabs;
    [objTabs, objItemsPlanner, objItemNames] = await promiseMenuJson;

    var setTips = new Set();
    var setTipsHtml = new Set();
    let $divDropdownSearch = $('<div>', { 'class': 'dropdown' });
    Object.entries(objTabs).forEach(([tabKey, tabData]) => {

        let $divDropdownSearchSection = $('<div>', { 'class': 'dropdown-section' });
        $divDropdownSearchSection.attr('data-tab-dropdown', tabKey)
        let $divDropdownSearchSectionHeader = $('<div>', { 'class': 'dropdown-item dropdown-section-item' });
        $divDropdownSearchSectionHeader.append(` 
                <div class="icon"><img src="../images/${tabData.info.icon}"></div>
                <span class="dropdown-section-name">${tabData.info.name}</span>
            `);
        $divDropdownSearchSection.append($divDropdownSearchSectionHeader);
        let $divDropdownSearchSectionItems = $('<div>', { 'class': 'dropdown-section-items' });

        let $divDropdownWrapper = $('<div>', { 'class': 'dropdown_wrap', 'id': `tab_dropdown_${tabKey}` });
        $divDropdownWrapper.attr('data-tab-dropdown', tabKey)

        $divDropdownWrapper.append(` 
            <div class="tab button_item dropdown_button">
                <div class="icon">
                    <img src="../images/${tabData.info.icon}">
                </div>
               <span class="dropdown-section-name">${tabData.info.name}</span>
            </div>
        `);
        let $divDropdown = $('<div>', { 'class': 'dropdown' });
        const intCategoriesCount = Object.keys(tabData.categories).length;

        Object.entries(tabData.categories).forEach(([categoryKey, categoryData]) => {

            let $divDropdownSection = $('<div>', { 'class': 'dropdown-section' });
            let $divDropdownSectionHeader = $('<div>', { 'class': 'dropdown-item dropdown-section-item' });

            if (typeof categoryData.info.img !== 'undefined') {
                $divDropdownSectionHeader.append(`<div class="icon"><img src="../images/${categoryData.info.img_item_section_path}${categoryData.info.img}.png"></div>`);
            } else {
                $divDropdownSectionHeader.addClass('no_icon');
            }
            $divDropdownSectionHeader.append(`<span class="dropdown-section-name">${categoryData.info.name}</span>`);
            $divDropdownSection.append($divDropdownSectionHeader);

            const strDividerHtml = `<div class="divider"></div>`;
            const arrItemsHtml = [];

            categoryData.items.forEach(function (intIndex) {

                if (intIndex == 'divider') {
                    arrItemsHtml.push(strDividerHtml);
                    return;
                }
                let strName;
                let strImage;
                let bolImage = false;
                let strItemKey = objKeyItemDict[intIndex][0];

                if (strItemKey in objItemsPlanner && 'colors' in objItemsPlanner[strItemKey]) {
                    objItemsPlanner[strItemKey].colors.forEach(function (strColor) {
                        strName = `${objItemsPlanner[strItemKey].name} (${strColor})`;
                        objNameDict[strItemKey] = objItemsPlanner[strItemKey].name;
                        const strSpriteKey = `${strItemKey}_${strColor}_blueprint`;

                        bolImage = true;
                        strImage = `../images/items/${strSpriteKey}.png`;

                        arrItemsHtml.push(` 
                        <div class="dropdown-item dropdown-item-drawable" data-key="${intIndex}" data-color="${strColor}">
                            ${bolImage ? '<div class="icon"><img src="' + strImage + '"></div>' : ''}
                            <span class="dropdown-section-name">${strName}</span>
                        </div>
                    `);

                        setTips.add(intIndex);
                        setTipsHtml.add(createTipDirection(intIndex));
                    });
                } else {
                    if (strItemKey in objItemsPlanner) {
                        strName = objItemsPlanner[strItemKey].name;
                        objNameDict[strItemKey] = strName;
                        if (typeof objItemsPlanner[strItemKey].img !== 'undefined') {
                            bolImage = true;
                            strImage = `../images/${objItemsPlanner[strItemKey].img}.png`;
                        } else if (objSpriteCategories.building?.includes(intIndex)) {
                            bolImage = true;
                            strImage = `../images/items/${strItemKey}_blueprint.png`;
                        }
                    } else if (strItemKey in objItemNames) {
                        bolImage = true;
                        strName = objItemNames[strItemKey];
                        objNameDict[strItemKey] = strName;
                        strImage = `../images/${categoryData.info.img_item_path}${strItemKey}.png`;
                    } else {
                        return;
                    }
                    arrItemsHtml.push(` 
                        <div class="dropdown-item dropdown-item-drawable" data-key="${intIndex}">
                            ${bolImage ? '<div class="icon"><img src="' + strImage + '"></div>' : ''}
                            <span class="dropdown-section-name">${strName}</span>
                        </div>
                    `);

                    setTips.add(intIndex);
                    setTipsHtml.add(createTipDirection(intIndex));
                }
            });

            if (intCategoriesCount != 1) {
                if (arrItemsHtml.length) {
                    $divDropdownSection.append($('<div>', { 'class': 'dropdown-section-items' }).html(arrItemsHtml.join('')));
                }
                $divDropdownSearchSectionItems.append($divDropdownSection.clone());
                $divDropdown.append($divDropdownSection);
            } else {
                while (arrItemsHtml.at(-1) === strDividerHtml) {
                    arrItemsHtml.pop();
                }
                $divDropdown.append(arrItemsHtml.map((strHtml) => strHtml.trim()).join(''));
                $divDropdownSearchSectionItems.append($divDropdown.clone().children());
            }
        });

        $divDropdownSearchSection.append($divDropdownSearchSectionItems);
        $divDropdownSearch.append($divDropdownSearchSection);

        $divDropdownWrapper.append($divDropdown);
        $('#tabs').append($divDropdownWrapper);
    });

    $('#search_items_wrapper').append($divDropdownSearch);
    initializeLocationControls();

    $('#planner').append([...setTipsHtml].join(''));

    const objDropdownItemsByKey = groupDropdownItemsByKey();
    setTips.forEach((intItemIndex) => {
        const template = document.getElementById(`tip_drawable_${intItemIndex}`);
        if (!template || template.querySelectorAll('.direction_icon').length < 2) {
            return;
        }

        tippy(objDropdownItemsByKey[intItemIndex] || [], {
            content() {
                const clone = template.cloneNode(true);
                clone.style.display = 'block';
                return clone;
            },
            appendTo: () => document.body,
            interactive: true,
            maxWidth: 370,
            delay: [500, 50],
        });
    });

    $('body').on('click', '.dropdown-item-drawable', function (e) {
        const intItemIndexSelected = parseInt($(this).attr('data-key'));
        const strDirection = $(this).attr('data-direction');
        const strColor = $(this).attr('data-color');

        updateCurrentlyDrawing(intItemIndexSelected, strDirection, strColor);
    });

    $('#drawn_elements_recent').on('click', '.drawn_elements_item', function (e) {
        e.preventDefault();
        const intItemIndexSelected = parseInt($(this).attr('data-key'));
        const strDirection = $(this).attr('data-direction') || false;
        const strColor = $(this).attr('data-color') || false;
        updateCurrentlyDrawing(intItemIndexSelected, strDirection, strColor);
    });

    renderRecentItems();

    // $('.dropdown-item-drawable').on('click', function (e) {
    //     const intItemIndexSelected = parseInt($(this).attr('data-key'));
    //     updateCurrentlyDrawing(intItemIndexSelected);
    // });

    //hide dropdowns on outside click
    $(document).on('click', function (e) {
        let jqTarget = e.target;
        if (($(e.target).closest('.dropdown-section-name').length || $(e.target).closest('.dropdown_button').length || $(e.target).closest('.icon').length)) {
            if ($(e.target).closest('.dropdown-section-item').length) {
                jqTarget = $(jqTarget).closest('.dropdown-section-item')
            } else if ($(e.target).closest('.dropdown_button').length) {
                jqTarget = $(jqTarget).closest('.dropdown_button')
            }
        }


        var jqDropdownWrap = $(jqTarget).closest('.dropdown_wrap');
        if ($(jqTarget).hasClass('dropdown-section-item')) {
            jqDropdownWrap = $(jqTarget).closest('.dropdown-section');
        }

        // close all other dropdowns
        $('.dropdown_wrap').not($(jqTarget).closest('.dropdown_wrap')).removeClass('open');

        // close all other subsections
        if ($(window).width() > 550) {
            const objParents = $('.dropdown-section').parents('.dropdown-section')
            $('.dropdown-section').not(jqDropdownWrap).not(objParents).removeClass('open');
        }

        // toggle current dropdown
        $(jqDropdownWrap).toggleClass('open');

        // close dropdown if item was selected
        if (!$(jqTarget).hasClass('dropdown-section-item') && !$(jqTarget).hasClass('dropdown_button') && !$(jqTarget).is('input')) {
            $(jqTarget).closest('.dropdown_wrap').removeClass('open');
        }
    });

    tippy('#sprinkler_radius', {
        content: 'Highlight tiles watered by Water Sprite Statues (2-tile radius) and Large Water Sprite Statues (3-tile radius)',
    });
    tippy('#wet_soil', {
        content: 'When placing crops on the map, automatically place wet soil underneath them',
    });
    tippy('#offseason', {
        content: 'Show healthy plant instead of a wilted one, even if that plant does not grow in chosen season',
    });
    tippy('#fruittrees', {
        content: 'Show trees with fruit. If off-season toggle is off, fruit appears only during the correct season',
    });
    tippy('#byset', {
        content: 'Show furniture items categorized by sets (Basic set, Bathroom Set...) instead of categories (Beds, Tables...)',
    });
    tippy('[data-tab="dragging_mode"]', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Drag map</p>
                  <p style="text-align: center;" class="save_file">drag with <code class="shortcut">wheel</code> in all modes</p>`,
        allowHTML: true,
    });
    tippy('[mode="dragging_mode"]', {
        content: 'Drag map',
    });
    tippy('[mode="selection_mode"]', {
        content: 'Select item or area',
    });
    tippy('[mode="drawing_mode"]', {
        content: 'Drawing mode',
    });
    tippy('#undo', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Undo, up to ${intAllowedVersions} changes</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">CTRL + Z</code></p>`,
        allowHTML: true,
    });
    tippy('#redo', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Redo, up to ${intAllowedVersions} changes</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">CTRL + Y</code>,<code class="shortcut">CTRL + SHIFT + Z</code></p>`,
        allowHTML: true,
    });
    tippy('#delete', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Clear map</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">del</code></p>`,
        allowHTML: true,
    });

    tippy('#save_image', {
        content: `
        <div class="tip">
            Save as image
            <div class="direction_icons">
                <div class="direction_icon" onclick="saveImage(1)">1x</div>
                <div class="direction_icon" onclick="saveImage(2)">2x</div>
                <div class="direction_icon" onclick="saveImage(5)">5x</div>
            </div>
        </div>
        `,
        allowHTML: true,
        interactive: true,
    });
    tippy('#upload_file', {
        content: 'Upload save file',
    });
    tippy('#section_copy_button', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Copy section</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">CTRL + C</code></p>`,
        allowHTML: true,
    });
    tippy('#section_cut_button', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Cut section</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">CTRL + X</code></p>`,
        allowHTML: true,
    });
    tippy('#section_delete_button', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Delete section</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">del</code></p>`,
        allowHTML: true,
    });
    tippy('#section_deselect_button', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Deselect</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">esc</code>, <code class="shortcut">right click</code></p>`,
        allowHTML: true,
    });
    tippy('#section_rotate_button', {
        content: `<p style="text-align: center; font-size: 14px;" class="save_file">Rotate</p>
                  <p style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; justify-content: center;" class="save_file">Shortcut: <code class="shortcut">R</code></p>`,
        allowHTML: true,
    });
    tippy('#save_file_icon', {
        content: `<p class="save_file">Your save file is processed only in your browser and is never uploaded or sent anywhere else.</p>
                  <p class="save_file">Tested and should work on v.0.15.0 save files</p>`,
        allowHTML: true,
    });
}

function changeHouseUpgrade(objElem) {
    if ($(objElem).hasClass('selected')) return;

    objMistriaDataPlanner.house_upgrade = parseInt($(objElem).attr('data-value'));

    saveDataPlanner();

    $('.dropdown-item.house_upgrade').removeClass('selected');
    $(`.dropdown-item.house_upgrade[data-value="${objMistriaDataPlanner.house_upgrade}"]`).addClass('selected');
    syncFarmhouseDesignPicker();

    addBackground();
    drawCollision();
}

function changeFarmhouseDesign(objElem) {
    const value = typeof objElem === 'string' ? objElem : $(objElem).attr('data-value');
    if (!FARMHOUSE_DESIGNS[value] || value === objMistriaDataPlanner.farmhouse_design) return;

    objMistriaDataPlanner.farmhouse_design = value;
    $('.dropdown-item.farmhouse_design').removeClass('selected');
    $(`.dropdown-item.farmhouse_design[data-value="${value}"]`).addClass('selected');
    saveDataPlanner();
    addBackground();
}

function changeSeason(objElem) {
    if ($(objElem).hasClass('selected')) return;

    objMistriaDataPlanner.season = $(objElem).attr('data-value');

    saveDataPlanner();

    $('.dropdown-item.season').removeClass('selected');
    $(`.dropdown-item.season[data-value="${objMistriaDataPlanner.season}"]`).addClass('selected');

    addBackground();
    drawGrassFix();
    changeSeasonInGrids();
}

function buildLocationCollisionGrid() {
    if (strActiveLocation === 'farm') {
        arrGrid_Diggable = arrGrid_DiggableFarm;
        arrGrid_RoomFloor = null;
        arrGrid_RoomWall = null;
        arrGrid_GreenhouseCrop = null;
        return;
    }
    const config = getLocationConfig();
    const createPlacementGrid = () =>
        Array.from({ length: objGrid.y }, () => Array(objGrid.x).fill(0));
    arrGrid_RoomFloor = createPlacementGrid();
    arrGrid_RoomWall = createPlacementGrid();
    arrGrid_GreenhouseCrop = createPlacementGrid();

    const openCells = (grid, cells) => {
        cells.forEach(([x, y]) => {
            if (grid[y]?.[x] !== undefined) {
                grid[y][x] = 1;
            }
        });
    };
    if (isHouseOverview()) {
        getHouseOverviewRooms().forEach(({ id, x: originX, y: originY }) => {
            const room = objRoomPlanner.rooms[id];
            openCells(arrGrid_RoomFloor, offsetRoomCells(room.floorPlacementCells, originX, originY));
            openCells(arrGrid_RoomWall, offsetRoomCells(room.wallPlacementCells, originX, originY));
        });
    } else {
        openCells(arrGrid_RoomFloor, config.floorPlacementCells || []);
        openCells(arrGrid_RoomWall, config.wallPlacementCells || []);
    }
    if (config.cropArea) {
        for (let y = config.cropArea.y0; y < config.cropArea.y1; y++) {
            for (let x = config.cropArea.x0; x < config.cropArea.x1; x++) {
                arrGrid_GreenhouseCrop[y][x] = 1;
            }
        }
    }

    arrGrid_Diggable = createPlacementGrid();
    for (let y = 0; y < objGrid.y; y++) {
        for (let x = 0; x < objGrid.x; x++) {
            arrGrid_Diggable[y][x] = arrGrid_RoomFloor[y][x] || arrGrid_RoomWall[y][x] ? 1 : 0;
        }
    }
}

function filterPlannerItems() {
    const category = getLocationConfig().category;
    const allowed = new Set(objSpriteCategories[category] || []);
    const furnitureItems = $(
        '#tab_dropdown_furniture_categories .dropdown-item-drawable[data-key],'
        + '#tab_dropdown_furniture_sets .dropdown-item-drawable[data-key],'
        + '#search_items_wrapper [data-tab-dropdown="furniture_categories"] .dropdown-item-drawable[data-key],'
        + '#search_items_wrapper [data-tab-dropdown="furniture_sets"] .dropdown-item-drawable[data-key]'
    );
    $('.dropdown-item-drawable.location-hidden').not(furnitureItems).removeClass('location-hidden');
    furnitureItems.each(function () {
        const itemIndex = parseInt($(this).attr('data-key'));
        $(this).toggleClass('location-hidden', allowed.size > 0 && !allowed.has(itemIndex));
    });
    $('#page').toggleClass('location-farm', strActiveLocation === 'farm');
    $('#page').toggleClass('location-house', !!getLocationConfig().surfaces && !isHouseOverview());
    $('#page').toggleClass('location-overview', isHouseOverview());
    $('#page').toggleClass('location-greenhouse', getLocationConfig().group === 'Greenhouse');
    syncFarmhouseDesignPicker();
    renderRecentItems();
}

function syncLocationSwitch() {
    const bolToFarm = strActiveLocation !== 'farm';
    $('#location_switch').toggleClass('to_farm', bolToFarm);
    $('#location_label').text(bolToFarm ? 'Switch to farm planner' : 'Switch to room planner');
}

let bolSwitchingLocation = false;

async function switchPlannerLocation() {
    if (bolSwitchingLocation) return;
    bolSwitchingLocation = true;
    try {
        await changePlannerLocation(strActiveLocation === 'farm' ? HOUSE_OVERVIEW_ID : 'farm');
    } finally {
        bolSwitchingLocation = false;
    }
}

async function changePlannerLocation(objElem) {
    const locationId = typeof objElem === 'string' ? objElem : $(objElem).attr('data-value');
    if (!isPlannerLocationAvailable(locationId) || locationId === strActiveLocation) return;

    if (strMode === 'surface_mode') updateCursorMode('selection_mode');

    prepareGridsForSaving();
    objLocationVersions[strActiveLocation] = {
        versions: arrVersions,
        current: intCurrentVersion,
    };
    saveDataPlanner();

    strActiveLocation = locationId;
    objMistriaDataPlanner.activeLocation = locationId;
    updateGridDimensions();
    buildLocationCollisionGrid();

    const locationState = objMistriaDataPlanner.locations[locationId];
    objMistriaDataPlanner.offsetCanvas = { ...(locationState.offsetCanvas || { x: 0, y: 0 }) };
    objMistriaDataPlanner.multiplier = locationState.multiplier || getMultiplierFitScreen();
    intMultiplierCanvas = objMistriaDataPlanner.multiplier;

    const history = objLocationVersions[locationId];
    arrVersions = history?.versions || [createHistorySnapshot()];
    intCurrentVersion = history?.current || 0;
    objLocationVersions[locationId] = { versions: arrVersions, current: intCurrentVersion };

    clearTempSection();
    objSelectionSection = false;
    objSelectionItems = false;
    Object.keys(objContainers).forEach((key) => {
        const container = objContainers[key];
        if (container?.parent) container.parent.removeChild(container);
        if (container) container.destroy({ children: true });
        objContainers[key] = null;
    });
    endChildSnap();
    objGraphics_Grid = null;
    objGraphics_subGrid = null;

    populateItemGrids();
    filterPlannerItems();
    syncLocationSwitch();
    $('#greenhouse_style').val(locationState.greenhouseStyle);

    await addBackground();
    drawGrassFix();
    drawGrid();
    drawCollision();
    drawPlanner();
    updateChecklist();
    resize();
    saveDataPlanner();
}

async function changeGreenhouseStyle(value) {
    if (getLocationConfig().group !== 'Greenhouse' || !objRoomPlanner.greenhouseStyles[value]) return;
    objMistriaDataPlanner.locations[strActiveLocation].greenhouseStyle = value;
    await drawRoomSurfaces();
    saveDataPlanner();
}

function resetZoom(strZoomDirection) {
    const objCanvasSize = {
        w: $('#canvas_wrapper').width(),
        h: $('#canvas_wrapper').height()
    }

    const intMultiplierFit = getMultiplierFitScreen();
    const intMultiplierCover = getMultiplierCoverScreen();

    let intZoomPercent = (intMultiplierCover * 100 / intMultiplierFit).toFixed();

    if (strZoomDirection === 'vertical') {
        if (objCanvasSize.w > objCanvasSize.h) {
            intZoomPercent = 100;
        }
    } else if (strZoomDirection === 'horizontal') {
        if (objCanvasSize.w < objCanvasSize.h) {
            intZoomPercent = 100;
        }
    } else {
        intZoomPercent = 100;
    }

    $('#zoomSlider').val(intZoomPercent);

    objMistriaDataPlanner.multiplier = (intZoomPercent * getMultiplierFitScreen()) / 100;

    resize();
}

function verifyZoomParameters() {
    intMultiplierCanvas = objMistriaDataPlanner.multiplier;

    if (intMultiplierCanvas > getMultiplierFitScreen()) {
        const intOffsetX = objMistriaDataPlanner.offsetCanvas.x * -1
        const intViewportWidth = $('#canvas_wrapper').width() / intMultiplierCanvas;
        if (intOffsetX + intViewportWidth > objCanvasDefault.width) {
            objMistriaDataPlanner.offsetCanvas.x = (objCanvasDefault.width - intViewportWidth) * -1
        }
        if (objMistriaDataPlanner.offsetCanvas.x > 0) {
            objMistriaDataPlanner.offsetCanvas.x = 0;
        }

        const intOffsetY = objMistriaDataPlanner.offsetCanvas.y * -1
        const intViewportHeight = $('#canvas_wrapper').height() / intMultiplierCanvas;
        if (intOffsetY + intViewportHeight > objCanvasDefault.height) {
            objMistriaDataPlanner.offsetCanvas.y = (objCanvasDefault.height - intViewportHeight) * -1
        }
        if (objMistriaDataPlanner.offsetCanvas.y > 0) {
            objMistriaDataPlanner.offsetCanvas.y = 0;
        }
    } else {
        objMistriaDataPlanner.offsetCanvas = {
            x: 0,
            y: 0,
        }
    }

    saveDataPlanner();
    updateMinimap();
}

function fitSize(container, content) {
    const scale = Math.min(
        container.w / content.w,
        container.h / content.h
    );

    return {
        w: content.w * scale,
        h: content.h * scale,
    };
}

function updateMinimap() {
    const objCanvasSize = {
        w: $('#canvas_wrapper').width(),
        h: $('#canvas_wrapper').height()
    }

    const intZoomPercent = (objMistriaDataPlanner.multiplier * 100) / getMultiplierFitScreen();
    let objSelectionSize = fitSize(objMinimapWrapperSize, objCanvasSize);
    let objMinimapSize = fitSize({ w: objSelectionSize.w, h: objSelectionSize.h }, objMinimapWrapperSize);
    let intMapScale = intZoomPercent / 100;

    let intSelectionScale = 1;

    let intMinimapRatio;

    if (objCanvasSize.w > objCanvasSize.h) {
        intMinimapRatio = objMinimapSize.h * intMapScale / objMinimapWrapperSize.h
    } else {
        intMinimapRatio = objMinimapSize.w * intMapScale / objMinimapWrapperSize.w;
    }

    if (intMinimapRatio > 1) {
        objMinimapSize = objMinimapWrapperSize;
        intMapScale = 1;
        intSelectionScale = 1 / intMinimapRatio;
    }

    const objZoomSelectionSize = {
        w: objSelectionSize.w * intSelectionScale,
        h: objSelectionSize.h * intSelectionScale,
    }

    $('#minimap').css({
        width: objMinimapSize.w * intMapScale + 'px',
        height: objMinimapSize.h * intMapScale + 'px'
    });

    $('#zoom_selection').css({
        width: objZoomSelectionSize.w,
        height: objZoomSelectionSize.h,
        left: objMistriaDataPlanner.offsetCanvas.x * -(objMinimapSize.w * intMapScale) / (objGrid.x * intGridCellSize),
        top: objMistriaDataPlanner.offsetCanvas.y * -(objMinimapSize.h * intMapScale) / (objGrid.y * intGridCellSize)
    })

    $('#zoom_precent').html(parseInt(intZoomPercent) + '%')


}

function getTopLeftCornerCanvas(objCellCoord) {
    const objCanvasSize = {
        w: $('#canvas_wrapper').width(),
        h: $('#canvas_wrapper').height()
    }
    const objCanvasCellCount = {
        x: objCanvasSize.w / intMultiplierCanvas / intGridCellSize,
        y: objCanvasSize.h / intMultiplierCanvas / intGridCellSize
    }

    return { x: objCellCoord.x - objCanvasCellCount.x / 2, y: objCellCoord.y - objCanvasCellCount.y / 2 }
}

function minimapInit() {
    let bolDraggingMinimap = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    const intZoomPercent = (objMistriaDataPlanner.multiplier * 100) / getMultiplierFitScreen();

    $('#zoomSlider').val(intZoomPercent);
    updateMinimap();

    $('#minimap_wrapper').css({
        width: objMinimapWrapperSize.w + 'px',
        height: objMinimapWrapperSize.h + 'px'
    });

    $('#minimap').on('click', function (e) {
        let objMinimapOffset = $(this).offset()

        let objClickedCellCoord = {
            x: Math.floor((e.pageX - objMinimapOffset.left) * objGrid.x / objMinimapWrapperSize.w),
            y: Math.floor((e.pageY - objMinimapOffset.top) * objGrid.y / objMinimapWrapperSize.h),
        };

        let objTopLeftCellCoord = getTopLeftCornerCanvas(objClickedCellCoord)

        objMistriaDataPlanner.offsetCanvas = {
            x: objTopLeftCellCoord.x * intGridCellSize * -1,
            y: objTopLeftCellCoord.y * intGridCellSize * -1,
        };
        resize();
    })
    $('#zoomSlider').on('input', function () {
        const intZoomPercent = parseInt($(this).val());
        objMistriaDataPlanner.multiplier = (intZoomPercent * getMultiplierFitScreen()) / 100;
        resize();
    })

    $('#zoom_selection').on('pointerdown', function (e) {
        bolDraggingMinimap = true;
        let rectOffset = $(this).offset();
        dragOffsetX = e.pageX - rectOffset.left;
        dragOffsetY = e.pageY - rectOffset.top;
    })

    $(document).on('pointerup', function (e) {
        bolDraggingMinimap = false;
    })

    $('#zoom_selection').on('pointermove', function (e) {
        if (!bolDraggingMinimap) return;

        let objMinimapOffset = $('#minimap').offset()

        let intDraggedToX = e.pageX - objMinimapOffset.left - dragOffsetX;
        let intDraggedToY = e.pageY - objMinimapOffset.top - dragOffsetY;

        //from minimap size to full size
        objMistriaDataPlanner.offsetCanvas = {
            x: intDraggedToX * objGrid.x * intGridCellSize / objMinimapWrapperSize.w * -1,
            y: intDraggedToY * objGrid.y * intGridCellSize / objMinimapWrapperSize.h * -1,
        };
        resize();
    })

    document.addEventListener('dragstart', (event) => {
        event.preventDefault();
    });
}

function getItemSaveKey(strDirection, strColor) {
    if (typeof strDirection === 'undefined' || !strDirection) {
        strDirection = 'none';
    }
    if (typeof strColor === 'undefined' || !strColor) {
        strColor = 'none';
    }

    if (strColor !== 'none' && strDirection !== 'none') {
        return strDirection + '_' + strColor;
    }
    if (strColor !== 'none') {
        return strColor;
    }
    if (strDirection !== 'none') {
        return strDirection;
    }
    return 'none';
}

function appendLayoutCoordinate(layout, saveKey, intItemIndex, x, y) {
    layout[saveKey] ??= {};
    layout[saveKey][intItemIndex] ??= [];
    layout[saveKey][intItemIndex].push([x, y]);
}

function prepareGridsForSaving() {
    if (isHouseOverview()) {
        prepareOverviewGridsForSaving();
        return;
    }

    objMistriaDataPlanner.layout[intSaveSlot][strActiveLocation] = {}
    const objLocationLayout = objMistriaDataPlanner.layout[intSaveSlot][strActiveLocation];
    for (let y = 0; y < objGridCombined.main_corner.length; y++) {
        for (let x = 0; x < objGridCombined.main_corner[0].length; x++) {

            const objCurrentItems = objGridCombined.main_corner[y][x] || {};

            Object.keys(objCurrentItems).forEach(function (strItemIndex) {

                const intItemIndex = parseInt(strItemIndex);

                if (intItemIndex === objSoilIndex.grass) {
                    return;
                }

                const saveKey = getItemSaveKey(
                    objGridCombined.main_corner[y][x][intItemIndex]?.direction,
                    objGridCombined.main_corner[y][x][intItemIndex]?.color
                );
                appendLayoutCoordinate(objLocationLayout, saveKey, intItemIndex, x, y);
            });
        }
    }
}

function prepareOverviewGridsForSaving() {
    const slot = objMistriaDataPlanner.layout[intSaveSlot];
    const rooms = getHouseOverviewRooms().map((room) => ({
        ...room,
        bounds: getRoomContentBounds(objRoomPlanner.rooms[room.id]),
    }));
    rooms.forEach(({ id }) => {
        slot[id] = {};
    });

    const roomAt = (x, y) => rooms.find(({ x: originX, y: originY, bounds }) => (
        x >= originX + bounds.minX && x < originX + bounds.maxX
        && y >= originY + bounds.minY && y < originY + bounds.maxY
    )) || null;

    for (let y = 0; y < objGridCombined.main_corner.length; y++) {
        for (let x = 0; x < objGridCombined.main_corner[0].length; x++) {
            const objCurrentItems = objGridCombined.main_corner[y][x] || {};
            const placement = roomAt(x, y);
            if (!placement) continue;

            Object.keys(objCurrentItems).forEach(function (strItemIndex) {
                const intItemIndex = parseInt(strItemIndex);
                if (intItemIndex === objSoilIndex.grass) {
                    return;
                }

                const saveKey = getItemSaveKey(
                    objGridCombined.main_corner[y][x][intItemIndex]?.direction,
                    objGridCombined.main_corner[y][x][intItemIndex]?.color
                );
                appendLayoutCoordinate(
                    slot[placement.id],
                    saveKey,
                    intItemIndex,
                    x - placement.x,
                    y - placement.y
                );
            });
        }
    }
}
function selectionNeighborBounds() {
    const coords = Object.values(objSelectionItems?.objItemCounts || {}).flat();
    if (!coords.length) {
        return { x0: 0, y0: 0, x1: objGrid.x, y1: objGrid.y };
    }
    const xs = coords.map((coord) => coord[0]);
    const ys = coords.map((coord) => coord[1]);
    return {
        x0: Math.min(...xs),
        y0: Math.min(...ys),
        x1: Math.max(...xs) + 1,
        y1: Math.max(...ys) + 1,
    };
}

function clearItemExtend(x, y, intItemIndex, arrSize) {
    if (itemUsesTreeFootprint(intItemIndex)) {
        const intTreeSize = arrSize[0] * 3;
        const objSectionCell = {
            x0: x - arrSize[0],
            x1: x - arrSize[0] + intTreeSize,
            y0: y - arrSize[0],
            y1: y - arrSize[0] + intTreeSize,
        };
        const edge = objSectionCell.x1 - objSectionCell.x0;
        const k = arrSize[0];
        for (let y1 = objSectionCell.y0; y1 < objSectionCell.y1; y1++) {
            for (let x1 = objSectionCell.x0; x1 < objSectionCell.x1; x1++) {
                const localX = x1 - objSectionCell.x0;
                const localY = y1 - objSectionCell.y0;
                const inCorner =
                    (localY < k && localX < k)
                    || (localY < k && localX >= edge - k)
                    || (localY >= edge - k && localX < k)
                    || (localY >= edge - k && localX >= edge - k);
                if (inCorner) continue;
                const extend = objGridCombined.main_extend[y1]?.[x1]?.[intItemIndex];
                if (extend?.coord?.[0] === x && extend?.coord?.[1] === y) {
                    delete objGridCombined.main_extend[y1][x1][intItemIndex];
                }
            }
        }
        return;
    }

    for (let y1 = y; y1 < y + arrSize[1]; y1++) {
        for (let x1 = x; x1 < x + arrSize[0]; x1++) {
            const extend = objGridCombined.main_extend[y1]?.[x1]?.[intItemIndex];
            if (extend?.coord?.[0] === x && extend?.coord?.[1] === y) {
                delete objGridCombined.main_extend[y1][x1][intItemIndex];
            }
        }
    }
}

function clearSelectedItems() {
    if (!objSelectionItems?.objItemCounts) return;
    Object.entries(objSelectionItems.objItemCounts).forEach(([itemIndex, coords]) => {
        coords.forEach(([x, y]) => {
            clearSection({ x0: x, x1: x + 1, y0: y, y1: y + 1 }, [itemIndex]);
        });
    });
}

function clearSection(objSection = { x0: 0, y0: 0, x1: objGrid.x, y1: objGrid.y }, arrItems = false) {
    bolChildHostsDirty = true;
    let arrRemoveItems = arrItems;

    for (var y = objSection.y0; y < objSection.y1; y++) {
        for (var x = objSection.x0; x < objSection.x1; x++) {

            if (!arrItems) {
                const objCurrentItems = objGridCombined.main_corner[y][x] || {};
                arrRemoveItems = Object.keys(objCurrentItems).map(strIndex => parseInt(strIndex));
            }

            arrRemoveItems.forEach(function (strItemIndexTemp) {
                const intItemIndexTemp = parseInt(strItemIndexTemp);

                if (typeof objGridCombined.main_corner[y][x][intItemIndexTemp] === 'undefined') {
                    return;
                }
                if (intItemIndexTemp in objGridCombined.main_corner[y][x] && 'sprite' in objGridCombined.main_corner[y][x][intItemIndexTemp]) {
                    const spriteTemp = objGridCombined.main_corner[y][x][intItemIndexTemp].sprite;
                    if (spriteTemp.parent !== null) {
                        spriteTemp.parent.removeChild(spriteTemp);
                    }
                }

                const placed = objGridCombined.main_corner[y][x][intItemIndexTemp];
                const strColor = placed?.color;
                const strDirection = placed?.direction;
                const arrSize = placed?.sprite?.meta?.size
                    || getSprite(intItemIndexTemp, [0, 0, 0, 0, 0, 0, 0, 0], strDirection, strColor).meta.size;

                delete objGridCombined.main_corner[y][x][intItemIndexTemp];
                clearItemExtend(x, y, intItemIndexTemp, arrSize);

            })
        }
    }
}
function changeSeasonInGrids(bolOnlyPlants = false) {
    for (let y = 0; y < objGridCombined.main_corner.length; y++) {
        for (let x = 0; x < objGridCombined.main_corner[0].length; x++) {
            const objCurrentItems = objGridCombined.main_corner[y][x] || {};
            const arrCellItems = Object.keys(objCurrentItems).map(strIndex => parseInt(strIndex));

            if (arrCellItems.length) {
                arrCellItems.forEach(function (intItemIndex) {

                    if (bolOnlyPlants && !(objSpriteCategories.crops.includes(intItemIndex) || objSpriteCategories.trees.includes(intItemIndex))) {
                        //skip if not crop or tree
                        return;
                    } else if (!bolOnlyPlants && objSpriteCategories.crops.includes(intItemIndex) && objMistriaDataPlanner.options.has('mode_offseason')) {
                        //skip if crop, but off seasonal ones are allowed
                        return;
                    }

                    const arrNeigbors = ('neigbors' in objGridCombined.main_corner[y][x][intItemIndex] ? objGridCombined.main_corner[y][x][intItemIndex].neigbors : [0, 0, 0, 0, 0, 0, 0, 0])
                    const strDirection = objGridCombined.main_corner[y][x][intItemIndex]?.direction;
                    const strColor = objGridCombined.main_corner[y][x][intItemIndex]?.color;

                    let sprite = objGridCombined.main_corner[y][x][intItemIndex].sprite;
                    if (sprite.parent) sprite.parent.removeChild(sprite);

                    sprite = getSprite(intItemIndex, arrNeigbors, strDirection, strColor);
                    sprite.eventMode = 'static';

                    sprite.position.set(x * intGridCellSize, y * intGridCellSize);
                    sprite.zIndex = getZindexbySpriteIndex(intItemIndex, y, sprite, x);
                    applyPlannerItemPosition(sprite, intItemIndex, x, y);
                    objGridCombined.main_corner[y][x][intItemIndex].sprite = sprite;
                    getPlannerSpriteContainer('ee', intItemIndex, x, y).addChild(sprite);
                });
            }
        }
    }
}
function populateItemGrids() {
    const matchColor = (colors, strDirection_Color) =>
        colors.find(color =>
            (strDirection_Color.includes(`_${color}`) || strDirection_Color == color)
        );

    const objLocationLayout = getActiveLayout();
    let setItems = new Set();
    let objNeighbors = {};
    objGridCombined.main_corner = Array.from({ length: objGrid.y }, () =>
        Array.from({ length: objGrid.x }, () => ({}))
    );
    objGridCombined.main_extend = Array.from({ length: objGrid.y }, () =>
        Array.from({ length: objGrid.x }, () => ({}))
    );

    Object.keys(objLocationLayout).forEach(function (strDirection_Color) {
        Object.keys(objLocationLayout[strDirection_Color]).forEach(function (strItemIndex) {
            const intItemIndex = parseInt(strItemIndex);
            const strColor = matchColor(buildingColors, strDirection_Color)
                ?? /(?:^|_)(v\d+)$/.exec(strDirection_Color)?.[1];
            let strDirection = '';

            if (typeof strColor === 'undefined') {
                strDirection = strDirection_Color;
            } else if (strDirection_Color.includes('_')) {
                strDirection = strDirection_Color.split('_')[0];
            } else {
                strDirection = 'none';
            }

            setItems.add(intItemIndex)
            const sprite = getSprite(intItemIndex, [0, 0, 0, 0, 0, 0, 0, 0], strDirection, strColor);
            const arrSize = sprite.meta.size;

            objLocationLayout[strDirection_Color][intItemIndex].forEach((arrCoord) => {
                const x = arrCoord[0];
                const y = arrCoord[1];
                if (x < 0 || y < 0 || x >= objGrid.x || y >= objGrid.y) return;

                objGridCombined.main_corner[y][x][intItemIndex] = {};
                if (strDirection !== 'none') {
                    objGridCombined.main_corner[y][x][intItemIndex].direction = strDirection;
                }

                if (typeof strColor !== 'undefined') {
                    objGridCombined.main_corner[y][x][intItemIndex].color = strColor;
                }

                if (itemUsesTreeFootprint(intItemIndex)) {
                    const intTreeSize = arrSize[0] * 3;
                    const objSection = {
                        x0: x - arrSize[0],
                        x1: x - arrSize[0] + intTreeSize,
                        y0: y - arrSize[0],
                        y1: y - arrSize[0] + intTreeSize,
                    }

                    const edge = objSection.x1 - objSection.x0;
                    const k = arrSize[0];

                    for (var y1 = objSection.y0; y1 < objSection.y1; y1++) {
                        for (var x1 = objSection.x0; x1 < objSection.x1; x1++) {
                            const localX = x1 - objSection.x0;
                            const localY = y1 - objSection.y0;

                            const inCorner =
                                (localY < k && localX < k) ||
                                (localY < k && localX >= edge - k) ||
                                (localY >= edge - k && localX < k) ||
                                (localY >= edge - k && localX >= edge - k);

                            if (inCorner) {
                                continue;
                            }

                            if (objGridCombined.main_extend[y1]?.[x1]) {
                                objGridCombined.main_extend[y1][x1][intItemIndex] = { 'coord': [x, y] };
                            }
                        }
                    }
                } else {
                    const objSection = {
                        x0: x,
                        x1: x + arrSize[0],
                        y0: y,
                        y1: y + arrSize[1],
                    }
                    for (var y1 = objSection.y0; y1 < objSection.y1; y1++) {
                        for (var x1 = objSection.x0; x1 < objSection.x1; x1++) {
                            if (objGridCombined.main_extend[y1]?.[x1]) {
                                objGridCombined.main_extend[y1][x1][intItemIndex] = { 'coord': [x, y] };
                            }
                        }
                    }
                }
            });
        });
    });


    const arrItems = [...setItems];

    const arrSeenFences = getCommonElements(arrItems, objSpriteCategories.fences)
    const arrSeenGround = getCommonElements(arrItems, objSpriteCategories.soil)
    const arrSeenCounters = getCommonElements(arrItems, objSpriteCategories.counter)

    const arrNeighborItems = [...arrSeenGround, ...arrSeenFences, ...arrSeenCounters];
    if (strActiveLocation === 'farm') {
        arrNeighborItems.push(objSoilIndex.grass);
    }

    arrNeighborItems.forEach((intIdx) => {
        objNeighbors[intIdx] = convertGridToNeighbours(intIdx);
    });

    rebuildChildHosts();

    for (let y = 0; y < objGridCombined.main_corner.length; y++) {
        for (let x = 0; x < objGridCombined.main_corner[0].length; x++) {

            const objCurrentItems = objGridCombined.main_corner[y][x] || {};
            const arrCellItems = Object.keys(objCurrentItems).map(strIndex => parseInt(strIndex));

            if (arrCellItems.length) {
                arrCellItems.forEach(function (intItemIndex) {
                    // const intItemIndex = parseInt(strItemIndex);
                    const arrNeigbors = (intItemIndex in objNeighbors ? objNeighbors[intItemIndex][y][x] : [0, 0, 0, 0, 0, 0, 0, 0])
                    const strDirection = objGridCombined.main_corner[y][x][intItemIndex]?.direction;
                    const strColor = objGridCombined.main_corner[y][x][intItemIndex]?.color;

                    const sprite = getSprite(intItemIndex, arrNeigbors, strDirection, strColor);
                    sprite.eventMode = 'static';

                    sprite.position.set(x * intGridCellSize, y * intGridCellSize);
                    sprite.zIndex = getZindexbySpriteIndex(intItemIndex, y, sprite, x);
                    applyPlannerItemPosition(sprite, intItemIndex, x, y);
                    objGridCombined.main_corner[y][x][intItemIndex].sprite = sprite;
                    objGridCombined.main_corner[y][x][intItemIndex].neigbors = arrNeigbors;
                });
            }

            //add grass item
            if (strActiveLocation === 'farm' && !hasCommonElement(arrCellItems, [objItemKeyDict['tile_main_exteriors'][0], objItemKeyDict['tile_soil'][0], objItemKeyDict['tile_soil_wet'][0]]) && objNeighbors[objSoilIndex.grass][y][x].includes(1)) {
                const arrNeigbors = objNeighbors[objSoilIndex.grass][y][x];
                const sprite = getSprite(objSoilIndex.grass, arrNeigbors);
                sprite.eventMode = 'static';

                sprite.position.set(x * intGridCellSize, y * intGridCellSize);
                sprite.zIndex = getZindexbySpriteIndex(objSoilIndex.grass, y, sprite);
                objGridCombined.main_corner[y][x][objSoilIndex.grass] = { 'sprite': sprite, 'neigbors': arrNeigbors };
            }
        }
    }
}

function loadDataPlanner() {
    objMistriaDataPlanner = JSON.parse(localStorage.getItem('mistria_data_planner'));

    if (objMistriaDataPlanner === null) {
        objMistriaDataPlanner = JSON.parse(JSON.stringify(objMistriaDataPlannerDefault));
    }

    objMistriaDataPlanner.farmhouse_design = getSelectedFarmhouseDesign();
    objMistriaDataPlanner.layout ??= { [intSaveSlot]: { farm: {} } };
    objMistriaDataPlanner.layout[intSaveSlot] ??= { farm: {} };
    objMistriaDataPlanner.bolStumpsMigrated = migrateStumpCoordinates(objMistriaDataPlanner);
    objMistriaDataPlanner.locations ??= {};
    Object.entries(objRoomPlanner.rooms).forEach(([locationId, config]) => {
        objMistriaDataPlanner.layout[intSaveSlot][locationId] ??= {};
        objMistriaDataPlanner.locations[locationId] ??= {
            offsetCanvas: { x: 0, y: 0 },
            multiplier: null,
            flooring: Object.keys(objRoomPlanner.surfaces.flooring)[0],
            wallpaper: Object.keys(objRoomPlanner.surfaces.wallpaper)[0],
            greenhouseStyle: 'white',
        };
    });
    const requestedLocation = requestedPlannerLocationFromUrl();
    const previousLocation = objMistriaDataPlanner.activeLocation;
    strActiveLocation = resolvePlannerLocation(
        requestedLocation !== null ? requestedLocation : previousLocation,
    );
    objMistriaDataPlanner.activeLocation = strActiveLocation;
    updateGridDimensions();

    const locationState = objMistriaDataPlanner.locations[strActiveLocation];
    objMistriaDataPlanner.offsetCanvas = locationState.offsetCanvas || objMistriaDataPlanner.offsetCanvas || { x: 0, y: 0 };
    objMistriaDataPlanner.multiplier = locationState.multiplier || getMultiplierFitScreen();

    arrVersions = [createHistorySnapshot()];
    objLocationVersions[strActiveLocation] = { versions: arrVersions, current: intCurrentVersion };
    intCurrentVersion = 0;

    objMistriaDataPlanner.multiplier = parseFloat(objMistriaDataPlanner.multiplier);
    intMultiplierCanvas = objMistriaDataPlanner.multiplier;

    // convert arrays to sets for to remove duplicates 
    objMistriaDataPlanner.options = ('options' in objMistriaDataPlanner ? new Set(objMistriaDataPlanner.options) : new Set(objMistriaDataPlannerDefault.options));
    objMistriaDataPlanner.options.delete('mode_rain');
    objMistriaDataPlanner.options.delete('mode_snow');
    objMistriaDataPlanner.recentItems = Array.isArray(objMistriaDataPlanner.recentItems)
        ? objMistriaDataPlanner.recentItems.slice(0, RECENT_ITEMS_MAX)
        : [];
    const bolLocationOverriddenByUrl = requestedLocation !== null && previousLocation !== strActiveLocation;
    if (objMistriaDataPlanner.bolStumpsMigrated || bolLocationOverriddenByUrl) {
        delete objMistriaDataPlanner.bolStumpsMigrated;
        saveDataPlanner();
    }
}

function versionControl(strAction = false) {
    bolMoveHistoryOpen = false;

    if ($(`#${strAction}`).hasClass('disabled')) {
        return;
    }
    if (strAction === 'undo') {
        if (intCurrentVersion) {
            intCurrentVersion = intCurrentVersion - 1;
        }
    }

    if (strAction === 'redo') {
        if (intCurrentVersion < arrVersions.length - 1) {
            intCurrentVersion = intCurrentVersion + 1;
        }
    }

    clearTempSection();
    objSelectionSection = false;
    $('#canvas_wrapper').css('cursor', '');
    objSelectionItems = false;
    toggleAdditionalControls();

    const arrChangedRooms = applyHistorySurfaces(arrVersions[intCurrentVersion].surfaces);
    saveDataPlanner(true, true);
    populateItemGrids();

    destroyPlannerItemContainers();

    drawPlanner();
    if (strActiveLocation === 'farm') {
        restoreFarmGeneratedSprites();
    }
    clearSurfacePreview();
    if (arrChangedRooms.some(({ id }) => !mapRoomSurfaceContainers.has(id))) {
        drawRoomSurfaces();
    } else {
        arrChangedRooms.forEach((room) => redrawRoomSurface(room));
    }
    updateChecklist();
}

function canonicalHistorySnapshot(value) {
    if (Array.isArray(value)) {
        const items = value.map(canonicalHistorySnapshot);
        return value.every(Array.isArray) ? items.sort() : items;
    }
    if (value && typeof value === 'object') {
        return Object.keys(value)
            .sort()
            .map((key) => [key, canonicalHistorySnapshot(value[key])])
            .filter(([, entry]) => !(Array.isArray(entry) && !entry.length));
    }
    return value;
}

function historySnapshotsMatch(snapshotA, snapshotB) {
    return JSON.stringify(canonicalHistorySnapshot(snapshotA)) === JSON.stringify(canonicalHistorySnapshot(snapshotB));
}

function saveDataPlanner(bolUpdateGrids = false, bolVersionChange = false, bolReplaceLastVersion = false) {

    // convert to array since JSON.stringify does not work on sets
    objMistriaDataPlanner.options = [...objMistriaDataPlanner.options];

    if (bolUpdateGrids) {
        if (!bolVersionChange) {
            prepareGridsForSaving();

            //if current version is not latest, split array
            if (intCurrentVersion < arrVersions.length - 1) {
                arrVersions = arrVersions.slice(0, intCurrentVersion + 1);
            }

            const snapshot = createHistorySnapshot();
            if (bolReplaceLastVersion && intCurrentVersion > 0) {
                if (historySnapshotsMatch(snapshot, arrVersions[intCurrentVersion - 1])) {
                    arrVersions.pop();
                    intCurrentVersion = arrVersions.length - 1;
                } else {
                    arrVersions[intCurrentVersion] = snapshot;
                }
            } else {
                arrVersions.push(snapshot);
                if (arrVersions.length > intAllowedVersions) {
                    arrVersions.shift();
                }

                intCurrentVersion = arrVersions.length - 1;
            }

        } else if (isHouseOverview()) {
            applyOverviewSnapshot(arrVersions[intCurrentVersion].layout);
        } else {
            objMistriaDataPlanner.layout[intSaveSlot][strActiveLocation] = arrVersions[intCurrentVersion].layout;
        }

        $('#undo').addClass('disabled');
        $('#redo').addClass('disabled');

        if (intCurrentVersion) {
            $('#undo').removeClass('disabled');
        }

        if (intCurrentVersion < arrVersions.length - 1) {
            $('#redo').removeClass('disabled');
        }

        $('#delete').removeClass('disabled');
    }

    objMistriaDataPlanner.locations ??= {};
    objMistriaDataPlanner.locations[strActiveLocation] ??= {};
    const locationState = objMistriaDataPlanner.locations[strActiveLocation];
    locationState.offsetCanvas = { ...objMistriaDataPlanner.offsetCanvas };
    locationState.multiplier = objMistriaDataPlanner.multiplier;
    objMistriaDataPlanner.activeLocation = strActiveLocation;
    localStorage.setItem('mistria_data_planner', JSON.stringify(objMistriaDataPlanner));

    objMistriaDataPlanner.options = ('options' in objMistriaDataPlanner ? new Set(objMistriaDataPlanner.options) : new Set(objMistriaDataPlannerDefault.options));
}

function defaultRoomSurfaces() {
    return {
        flooring: Object.keys(objRoomPlanner.surfaces.flooring)[0],
        wallpaper: Object.keys(objRoomPlanner.surfaces.wallpaper)[0],
    };
}

function resetRoomSurfaces(locationIds) {
    const defaults = defaultRoomSurfaces();
    locationIds.forEach((id) => {
        objMistriaDataPlanner.locations ??= {};
        objMistriaDataPlanner.locations[id] ??= {};
        objMistriaDataPlanner.locations[id].flooring = defaults.flooring;
        objMistriaDataPlanner.locations[id].wallpaper = defaults.wallpaper;
    });
}

function clearMap() {
    if ($(`#delete`).hasClass('disabled')) {
        return;
    }

    clearTempSection();
    objSelectionSection = false;
    $('#canvas_wrapper').css('cursor', '');
    objSelectionItems = false;
    toggleAdditionalControls();

    if (strActiveLocation === 'farm') {
        objMistriaDataPlanner.layout[intSaveSlot].farm = JSON.parse(JSON.stringify(objMistriaDataPlannerDefault.layout[intSaveSlot].farm));
        delete objMistriaDataPlanner.layout[intSaveSlot].farm['none']['1'];
    } else if (isHouseOverview()) {
        const rooms = getHouseOverviewRooms();
        rooms.forEach(({ id }) => {
            objMistriaDataPlanner.layout[intSaveSlot][id] = {};
        });
        resetRoomSurfaces(rooms.map(({ id }) => id));
    } else {
        objMistriaDataPlanner.layout[intSaveSlot][strActiveLocation] = {};
        if (getLocationConfig()?.surfaces) {
            resetRoomSurfaces([strActiveLocation]);
        }
    }
    populateItemGrids();

    saveDataPlanner(true);

    destroyPlannerItemContainers();

    drawPlanner();
    if (strActiveLocation === 'farm') {
        restoreFarmGeneratedSprites();
    } else {
        drawRoomSurfaces();
    }
    updateChecklist();

    $('#delete').addClass('disabled');
}

function throttle(fn, time) {
    let timeout = null;
    return function () {
        if (timeout) return;
        const context = this;
        const args = arguments;
        const later = () => {
            fn.call(context, ...args);
            timeout = null;
        }
        timeout = setTimeout(later, time);
    }
}
const handleResize = () => {
    //make map stay the same size
    const intMultiplierFit = getMultiplierFitScreen();
    const intMultiplierZoomMax = (intMaxSize / intMultiplierFit) * 100;
    const intCurrentMultiplier = intMultiplierCanvas
    const intNewMultiplier = objMistriaDataPlanner.multiplier;

    let intZoomPercent = (intCurrentMultiplier * 100) / getMultiplierFitScreen();

    if (intCurrentMultiplier !== intNewMultiplier) {
        intZoomPercent = (intCurrentMultiplier * 100) / getMultiplierFitScreen();
        intZoomPercent = Math.round(intZoomPercent)
        if (intZoomPercent < 50) {
            intZoomPercent = 50;
        }
        if (intZoomPercent > intMultiplierZoomMax) {
            intZoomPercent = Math.round(intMultiplierZoomMax);
        }

        objMistriaDataPlanner.multiplier = (intZoomPercent * getMultiplierFitScreen()) / 100;
    }
    $('#zoomSlider').val(intZoomPercent);
    $('#zoomSlider').attr('max', Math.round(intMultiplierZoomMax));

    resize();
    objPIXIapp.resize();
}
const handleResizeThrottled = throttle(handleResize, 250);
const resizeObserver = new ResizeObserver((entries) => {
    handleResizeThrottled();
});

function preventAction() {
    resetDrawingVariables();
    bolPreventDrawing = true;
    objSelectionSection = false;
    $('#canvas_wrapper').css('cursor', '');
    objSelectionItems = false;
    toggleAdditionalControls();

    // console.log('bolPreventDrawing')
    if (objGridCombined.cursor_corner !== false) {
        clearTempSection();

        if (strMode === 'drawing_mode') {
            generateTempSection();
        } else {
            objGridCombined.cursor_corner = [];
            clearTempSection();
            // generateTempSection();
        }
    }

}

function saveImage(intScale) {
    objContainer_Wrapper.scale = intScale;
    const canvas = objPIXIapp.renderer.extract.canvas(objPIXIapp.stage);

    canvas.toBlob((blob) => {
        if (!blob) {
            console.error("Blob creation failed");
            return;
        }

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = 'canvas.png';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    });
    objContainer_Wrapper.scale = intMultiplierCanvas;
}

function sectionActions(strAction) {
    switch (strAction) {
        case "copy":
        case "cut":
            bolIsDraggingSection = true;
            if (selectionHovered(lastMousePosition)) {
                objDraggingSectionOffset = calculateOffsetSection(lastMousePosition);
            }

            let objSelection = getSelection(lastMousePosition);
            clearTempSection();
            generateTempSection(objSelection, lastMousePosition, false);
            moveTempSection(resolveChildSnap({
                x: lastMousePosition.x + objDraggingSectionOffset.x,
                y: lastMousePosition.y + objDraggingSectionOffset.y
            }));

            if (strAction === 'cut') {
                const neighborBounds = selectionNeighborBounds();
                clearSelectedItems();

                const region = recalculateNeigborSprites(neighborBounds);
                drawPlannerRegion(region, 'ee', true);

                saveDataPlanner(true);
                updateChecklist();
            }
            break;
        case "delete":
            {
                const neighborBounds = selectionNeighborBounds();
                clearSelectedItems();

                const region = recalculateNeigborSprites(neighborBounds);
                drawPlannerRegion(region, 'ee', true);

                clearTempSection();
                objSelectionSection = false;
                $('#canvas_wrapper').css('cursor', '');
                objSelectionItems = false;
                toggleAdditionalControls();

                saveDataPlanner(true);
                updateChecklist();
            }

            break;
        case "deselect":
            updateCursorMode('selection_mode');
            toggleAdditionalControls();
            break;
        case "rotate":
            const directions = ['east', 'north', 'west', 'south'];
            const arrAvailableDirections = [];
            directions.forEach((strDirection) => {
                if (objSpriteCategories[strDirection].includes(intCurrentlyDrawing)) {
                    arrAvailableDirections.push(strDirection);
                }
            });

            const intAvailableDirectionsCount = arrAvailableDirections.length;

            if (intAvailableDirectionsCount > 1) {
                const intCurrentIndex = arrAvailableDirections.indexOf(strCurrentDirection);
                let intNextDirectionIndex = intCurrentIndex + 1;

                if (intNextDirectionIndex === intAvailableDirectionsCount) {
                    intNextDirectionIndex = 0;
                }

                updateCurrentlyDrawing(intCurrentlyDrawing, arrAvailableDirections[intNextDirectionIndex], strCurrentColor);
                moveTempSection(lastMousePosition);
            } else {
                cycleVariant();
            }

            break;
    }
}

function showPlannerErrorAlert(error) {
    const $canvas = $('#canvas_wrapper');
    if (!$canvas.length || $('#planner_error_alert').length) return;

    const message = error && error.message ? error.message : 'The planner failed to load.';
    const $alert = $(`
        <div id="planner_error_alert" class="alert show">
            <div class="icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
            </div>
            <div class="info">
                <span><b>Something went wrong.</b> Please copy the error message and send it to me on 
                <a href="https://www.reddit.com/r/FieldsOfMistriaGame/comments/1rjqnvu/progress_tracker_v0151/">Reddit</a> or 
                create an issue on <a href="https://github.com/HozBlic/hozblic.github.io/issues">GitHub</a></span>
                <br>
                <br>
                <span class="planner_error_message"></span>
            </div>
            <button type="button" class="planner_error_close" aria-label="Dismiss">×</button>
        </div>
    `);

    $alert.find('.planner_error_message').text(message);
    $alert.find('.planner_error_close').on('click', () => $alert.remove());
    $canvas.before($alert);
}

$(function () {
    (async () => {
        try{
        const fetchJson = (url) => fetch(url).then((response) => response.json());
        const promiseMenuJson = Promise.all([
            fetchJson('../json/tabs_planner.json?v=7'),
            fetchJson('../json/items_planner.json?v=4'),
            fetchJson('../json/item_names.json?v=1'),
        ]);
        let objKeyItems, objItemKeys;
        [objRoomPlanner, objKeyItems, objItemKeys, objSpriteCategories, objZindex_Items, arrGrid_Collision, arrCollisionUpgradeGrid, arrGrid_Diggable] = await Promise.all([
            fetchJson('../json/rooms_planner.json?v=1'),
            fetchJson('../json/dict.json?v=5'),
            fetchJson('../json/dict_reverse.json?v=5'),
            fetchJson('../json/categories.json?v=8'),
            fetchJson('../json/zindexes.json?v=4'),
            fetchJson('../json/collision.json'),
            fetchJson('../json/collision_houseupgrade.json'),
            fetchJson('../json/diggable.json'),
        ]);
        trimAllHouseBlackBorders();
        registerHouseOverviewRoom();
        objKeyItemDict = objKeyItems;
        objItemKeyDict = objItemKeys;

        objSoilIndex = {
            'grass': objItemKeyDict['tile_grassautotile'][0],
            'soil': objItemKeyDict['tile_soil'][0],
            'wetSoil': objItemKeyDict['tile_soil_wet'][0],
            'exterior': objItemKeyDict['tile_main_exteriors'][0],
        }

        const intBorderFenceIndex = objItemKeyDict['border_fence'][0];
        const intStarterFenceIndex = objItemKeyDict['starter_wood_fence'][0];
        const objDefaultItems = objMistriaDataPlannerDefault.layout[0].farm.none;
        arrDefaultElements = objDefaultItems[intBorderFenceIndex].concat(objDefaultItems[intStarterFenceIndex]).map(arrCoord => arrCoord.join(","));

        arrGrid_DiggableFarm = arrGrid_Diggable;

        objPlannerDiv = document.getElementById('canvas_wrapper');

        await loadDataPlanner();
        buildLocationCollisionGrid();
        await loadMenuItems(promiseMenuJson);

        // return;

        // Create a new application
        objPIXIapp = new PIXI.Application();

        // Initialize the application
        await objPIXIapp.init({ backgroundAlpha: 0, antialias: false, resizeTo: objPlannerDiv });

        // Append the application canvas to the document body
        objPlannerDiv.appendChild(objPIXIapp.canvas);

        //create wrapper container
        objContainer_Wrapper = new PIXI.Container();
        objContainer_Wrapper.sortableChildren = true;
        objPIXIapp.stage.addChild(objContainer_Wrapper);

        //load textures
        sprites = await SpriteStore.getInstance();
        initVariantTips();

        objPIXIapp.stage.eventMode = 'static';
        objPIXIapp.stage.hitArea = objPIXIapp.screen;

        objPIXIapp.stage.sortableChildren = true;
        objContainer_Wrapper.interactiveChildren = false;

        populateItemGrids();
        minimapInit();

        $(document).keyup(function (e) {
            if (e.key === "Escape") {
                sectionActions('deselect');
            } if ((e.key === 'r' || e.key === 'R')) {
                sectionActions('rotate');
            } else if (e.key == "Delete" && strMode == "selection_mode" && objSelectionSection) {
                sectionActions('delete');
            } else if ((e.ctrlKey || e.metaKey)) {
                if (e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
                    versionControl('redo');
                } else if (e.key === 'y') {
                    versionControl('redo');
                } else if ((e.key === 'z' || e.key === 'Z')) {
                    versionControl('undo');
                } else if ((e.key === 'c' || e.key === 'C')) {
                    sectionActions('copy');
                } else if ((e.key === 'x' || e.key === 'X')) {
                    sectionActions('cut');
                } else if (e.key === 'v') {
                    if (strMode == "selection_mode" && objSelectionSection && bolIsDraggingSection) {
                        placeTempSection(resolveChildSnap({
                            x: lastMousePosition.x + objDraggingSectionOffset.x,
                            y: lastMousePosition.y + objDraggingSectionOffset.y
                        }), false);
                    }
                }
            }
        });

        document.addEventListener('mousedown', (e) => {
            if (e.button === 2 && (e.buttons & 1) && (bolIsDragging || bolIsDraggingSection) && (strMode === 'drawing_mode' || strMode === 'selection_mode')) {
                preventAction();
            }
        });

        // clicking and dragging
        objPIXIapp.stage.on('pointerdown', (e) => {
            if ($('#tabs .dropdown_wrap.open').length) {
                return;
            }
            objStartCellCoord = getClickedCell(e);
            objStartOffset = { x: objMistriaDataPlanner.offsetCanvas.x, y: objMistriaDataPlanner.offsetCanvas.y };
            objPrevCellCoord = objStartCellCoord

            if (strMode == "selection_mode" && e.data.originalEvent.button === 0) {
                if (bolIsDraggingSection) {

                    placeTempSection(resolveChildSnap({
                        x: objStartCellCoord.x + objDraggingSectionOffset.x,
                        y: objStartCellCoord.y + objDraggingSectionOffset.y
                    }))

                    resetDrawingVariables();
                    objSelectionSection = false;
                    $('#canvas_wrapper').css('cursor', '');
                    objSelectionItems = false;
                } else if (selectionHovered(objStartCellCoord) || (typeof objSelectionItems.objItemCounts !== 'undefined' && !objSelectionSection)) {
                    //if already has a selection and is hovered or is hovered but has not been selected
                    if (!selectionHovered(objStartCellCoord)) {
                        clearTempSection();
                        objSelectionSection = false;
                        $('#canvas_wrapper').css('cursor', '');
                        objSelectionItems = false;
                    }

                    bolIsDraggingSection = true;
                    bolSectionLeftStartCell = false;
                    clearTempSection();
                    const objSelection = getSelection(objStartCellCoord);
                    generateTempSection(objSelection, objStartCellCoord, false);
                    if (!objSelectionSection) {
                        objSelectionSection = getSelection(objStartCellCoord);
                    }
                    objDraggingSectionOffset = calculateOffsetSection(objStartCellCoord);
                    moveTempSection(resolveChildSnap({
                        x: objStartCellCoord.x + objDraggingSectionOffset.x,
                        y: objStartCellCoord.y + objDraggingSectionOffset.y,
                    }));

                    const neighborBounds = selectionNeighborBounds();
                    clearSelectedItems();
                    bolMoveHistoryOpen = true;
                    updateChecklist();

                    requestAnimationFrame(() => {
                        if (!bolIsDraggingSection) return;
                        const region = recalculateNeigborSprites(neighborBounds);
                        drawPlannerRegion(region, 'ee', false);
                        saveDataPlanner(true);
                    });
                } else {
                    if (objSelectionSection) {
                        //clear out previous selection
                        clearTempSection();
                        objSelectionSection = false;
                        $('#canvas_wrapper').css('cursor', '');
                        objSelectionItems = false;
                        let objSelection = getSelection(objStartCellCoord);
                        generateTempSection(objSelection, objStartCellCoord);
                    }

                    bolIsDragging = true;
                }
            } else if (e.data.originalEvent.button === 0 || e.data.originalEvent.button === 1) {  // left click or middle
                bolIsDragging = true;
                if (e.data.originalEvent.button === 1) { //if was dragged with middle click
                    $('#canvas_wrapper').css('cursor', 'grabbing');

                    bolPreventDrawing = true;
                    if (strMode == "selection_mode") {
                        bolPickup = true;
                    }
                }
            } else {
                if (e.data.originalEvent.button === 2 && (strMode == "drawing_mode" || strMode === 'surface_mode')) {
                    updateCursorMode('selection_mode');
                }
                preventAction();
                bolPreventDrawing = true;
            }
            toggleAdditionalControls();
        });

        objPIXIapp.stage.on('pointermove', (e) => {
            const objCurrentCellCoord = getClickedCell(e);
            lastMousePosition = objCurrentCellCoord;
            syncHoverCoordinates(getHoveredCell(e));

            const buttons = e.data.originalEvent.buttons;
            if (buttons === 4 || strMode === 'dragging_mode') { // dragging with middle button or dragging mode activated
                if (objPrevCellCoord.x === objCurrentCellCoord.x && objPrevCellCoord.y === objCurrentCellCoord.y) {
                    return;
                }
                dragMap(objCurrentCellCoord);
                if (bolIsDragging) {
                    // dragging mode with left click
                    $('#canvas_wrapper').css('cursor', 'grabbing');
                }

                bolPickup = false;
            } else if (strMode === 'surface_mode') {
                previewSurfaceAt(objCurrentCellCoord);
                objPrevCellCoord = objCurrentCellCoord;
            } else {
                if (objPrevCellCoord.x === objCurrentCellCoord.x && objPrevCellCoord.y === objCurrentCellCoord.y) {
                    return;
                }

                if (!bolPreventDrawing) {
                    let objSelection = getSelection(objCurrentCellCoord);

                    if (strMode == "drawing_mode" && bolIsDragging) {
                        clearTempSection();
                        generateTempSection(objSelection, objCurrentCellCoord);
                    } else if (strMode == "selection_mode") {

                        if (objSelectionSection) {
                            if (bolIsDraggingSection) {
                                if (objCurrentCellCoord.x !== objStartCellCoord.x || objCurrentCellCoord.y !== objStartCellCoord.y) {
                                    bolSectionLeftStartCell = true;
                                }
                                moveTempSection(resolveChildSnap({
                                    x: objCurrentCellCoord.x + objDraggingSectionOffset.x,
                                    y: objCurrentCellCoord.y + objDraggingSectionOffset.y
                                }));
                            } else if (selectionHovered(objCurrentCellCoord) !== selectionHovered(objPrevCellCoord)) {
                                clearTempSection();
                                generateTempSection(objSelection, objCurrentCellCoord, selectionHovered(objCurrentCellCoord));
                            }
                        } else {
                            clearTempSection();
                            objSelectionSection = false;
                            $('#canvas_wrapper').css('cursor', '');
                            objSelectionItems = false;
                            generateTempSection(objSelection, objCurrentCellCoord);
                        }
                    } else {
                        moveTempSection(resolveChildSnap(objCurrentCellCoord));
                    }
                }
                objPrevCellCoord = objCurrentCellCoord;
            }
        });

        objPIXIapp.stage.on('pointerup', (e) => {
            const objCurrentCellCoord = getClickedCell(e);

            if (strMode === 'dragging_mode') {
                //click on map to jump around

                const rect = objPIXIapp.canvas.getBoundingClientRect();

                let scaleX = objPIXIapp.screen.width / rect.width;
                let scaleY = objPIXIapp.screen.height / rect.height;

                const objMovement = {
                    x: (Math.max(objStartCellCoord.eventX, objCurrentCellCoord.eventX) - Math.min(objStartCellCoord.eventX, objCurrentCellCoord.eventX)) / scaleX * intMultiplierCanvas,
                    y: (Math.max(objStartCellCoord.eventY, objCurrentCellCoord.eventY) - Math.min(objStartCellCoord.eventY, objCurrentCellCoord.eventY)) / scaleY * intMultiplierCanvas,
                }

                // clicked with left click and was not dragged more than 5px
                if (e.data.originalEvent.button === 0 && (objMovement.x < 5 && objMovement.y < 5)) {
                    let objTopLeftCellCoord = getTopLeftCornerCanvas(objStartCellCoord)

                    objMistriaDataPlanner.offsetCanvas = {
                        x: objTopLeftCellCoord.x * intGridCellSize * -1,
                        y: objTopLeftCellCoord.y * intGridCellSize * -1,
                    };
                    resize();
                }
                resetDrawingVariables();
                $('#canvas_wrapper').css('cursor', '');
            } else if (strMode === 'surface_mode') {
                const objPressedRoom = getSurfaceRoomAt(objStartCellCoord.x, objStartCellCoord.y);
                const objReleasedRoom = getSurfaceRoomAt(objCurrentCellCoord.x, objCurrentCellCoord.y);
                if (e.data.originalEvent.button === 0 && !bolPreventDrawing && objPressedRoom && objPressedRoom.id === objReleasedRoom?.id) {
                    applySurfaceAt(objCurrentCellCoord);
                }
                resetDrawingVariables();
                previewSurfaceAt(objCurrentCellCoord);
            } else {
                if (bolPickup) {
                    let objSelection = getSelection(objCurrentCellCoord);
                    const arrGrid_CoveredSlice2D = slice2D(objGridCombined.main_extend, objSelection.x0, objSelection.x1, objSelection.y0, objSelection.y1);

                    const objAllSeenItems = arrGrid_CoveredSlice2D
                        .flat()
                        .reduce((acc, obj) => (
                            Object.entries(obj).forEach(([k, { coord }]) => {
                                const key = coord.join(','); // "x,y"
                                if (strActiveLocation === 'farm' && arrDefaultElements.includes(key)) {
                                    return;
                                }

                                acc[k] ??= []; //questionable chatgpt stuff

                                if (!acc[k].some(c => c.join(',') === key)) {
                                    acc[k].push(coord);
                                }
                            }),
                            acc
                        ), {});

                    const arrAllSeenItems = Object.keys(objAllSeenItems).map(Number);
                    // const arrAllSeenItems = arrGrid_CoveredSlice2D
                    //     .flat()
                    //     .flatMap(obj => Object.keys(obj).map(Number));

                    const { id: highestId } = arrAllSeenItems.reduce((highestFound, itemId) => {
                        const arrCoord = objAllSeenItems[itemId][0];
                        const sprite = objGridCombined.main_corner[arrCoord[1]]?.[arrCoord[0]]?.[itemId]?.sprite;
                        const checkZ = getZindexbySpriteIndex(itemId, arrCoord[1], sprite, arrCoord[0]);
                        if (checkZ > highestFound.zIndex) { return { id: itemId, zIndex: checkZ } }
                        return highestFound;
                    }, { id: 0, zIndex: 0 });

                    if (highestId) {
                        // only one element of each type should be here
                        const arrCoord = objAllSeenItems[highestId][0];
                        const strDirection = objGridCombined.main_corner[arrCoord[1]][arrCoord[0]][highestId]?.direction;
                        const strColor = objGridCombined.main_corner[arrCoord[1]][arrCoord[0]][highestId]?.color;

                        resetDrawingVariables();
                        updateCurrentlyDrawing(highestId, strDirection, strColor);
                    }
                    $('#canvas_wrapper').css('cursor', '');
                } else if (!bolPreventDrawing && objGridCombined.cursor_corner !== false) {
                    if (strMode === 'drawing_mode') {
                        placeTempSection(resolveChildSnap(objCurrentCellCoord));
                        resetDrawingVariables();
                        objSelectionSection = false;
                        $('#canvas_wrapper').css('cursor', '');
                        objSelectionItems = false;

                    } else if (strMode === 'selection_mode') {

                        if (bolIsDraggingSection) {
                            if (!bolSectionLeftStartCell && objStartCellCoord.x === objCurrentCellCoord.x && objStartCellCoord.y === objCurrentCellCoord.y) {
                                return;
                            }
                            placeTempSection(resolveChildSnap({
                                x: objCurrentCellCoord.x + objDraggingSectionOffset.x,
                                y: objCurrentCellCoord.y + objDraggingSectionOffset.y
                            }))
                            resetDrawingVariables();
                            objSelectionSection = false;
                            $('#canvas_wrapper').css('cursor', '');
                            objSelectionItems = false;
                        } else {
                            objSelectionSection = getSelection(objCurrentCellCoord);
                            updateChecklist();
                            $('#canvas_wrapper').css('cursor', '');

                            //go in hovered state
                            clearTempSection();
                            generateTempSection(objSelectionSection, objCurrentCellCoord, selectionHovered(objCurrentCellCoord));
                        }

                        bolIsDragging = false;
                    }
                } else {
                    $('#canvas_wrapper').css('cursor', '');
                    resetDrawingVariables();
                }
            }
            toggleAdditionalControls();
        });

        objPIXIapp.stage.on('pointerupoutside', (e) => {
            resetDrawingVariables();
            $('#canvas_wrapper').css('cursor', '');
            toggleAdditionalControls();
        });

        objPIXIapp.canvas.addEventListener('pointerleave', () => {
            clearSurfacePreview();
            syncHoverCoordinates(null);
        });

        objPIXIapp.stage.on('wheel', (e) => {
            const intMultiplierFit = getMultiplierFitScreen();
            const intMultiplierZoomMax = (intMaxSize / intMultiplierFit) * 100;

            let intZoomPercent = objMistriaDataPlanner.multiplier * 100 / intMultiplierFit;

            intZoomPercent = intZoomPercent + e.deltaY * -0.5;
            intZoomPercent = Math.round(intZoomPercent);

            if (intZoomPercent < 50) {
                intZoomPercent = 50;
            }

            if (intZoomPercent > intMultiplierZoomMax) {
                intZoomPercent = Math.round(intMultiplierZoomMax);
            }

            objMistriaDataPlanner.multiplier = (intZoomPercent * getMultiplierFitScreen()) / 100;
            $('#zoomSlider').val(intZoomPercent);

            // center against cursor location
            // const objCurrentCellCoord = getClickedCell(e);
            // let objTopLeftCellCoord = getTopLeftCornerCanvas(objCurrentCellCoord)

            // objMistriaDataPlanner.offsetCanvas = {
            //     x: objTopLeftCellCoord.x * intGridCellSize * -1,
            //     y: objTopLeftCellCoord.y * intGridCellSize * -1,
            // };
            resize();
        });

        addBackground();
        drawGrassFix();

        drawGrid();
        drawCollision();

        // addTestData(4);
        // updateCurrentlyDrawing(416);
        // updateCursorMode('selection_mode');

        drawPlanner();
        updateChecklist();

        resizeObserver.observe(document.getElementById('canvas_wrapper'));

        $('#canvas_wrapper').removeClass('loading');

        setTimeout(() => {
            handleResize();
        }, 150);

        } catch (error) {
            console.error(error);
            showPlannerErrorAlert(error);
        }
    })();
});