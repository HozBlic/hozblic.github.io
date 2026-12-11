var objImportedSave = null;
const SAVE_FARM_MARKER = 0;
const SAVE_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;
const SAVE_U64_SIZE = 8;

function SaveFormatError(message) {
    const err = new Error(message);
    err.name = "SaveFormatError";
    return err;
}

function SaveReader(data) {
    this.data = data instanceof Uint8Array ? data : new Uint8Array(data);
    this.offset = 0;
    this.view = new DataView(this.data.buffer, this.data.byteOffset, this.data.byteLength);
}

SaveReader.prototype.remaining = function () {
    return this.data.length - this.offset;
};

SaveReader.prototype.read = function (size, label) {
    const end = this.offset + size;
    if (size < 0 || end > this.data.length) {
        throw SaveFormatError("truncated " + label);
    }
    const value = this.data.subarray(this.offset, end);
    this.offset = end;
    return value;
};

SaveReader.prototype.readU64 = function (label) {
    const start = this.offset;
    this.read(SAVE_U64_SIZE, label);
    const low = this.view.getUint32(start, true);
    const high = this.view.getUint32(start + 4, true);
    if (high > 0x1FFFFF) {
        throw SaveFormatError(label + " is too large");
    }
    return high * 0x100000000 + low;
};

function inflateSave(data) {
    try {
        return pako.inflate(data);
    } catch (exc) {
        throw SaveFormatError("invalid zlib stream: " + (exc && exc.message ? exc.message : exc));
    }
}

function validateSaveName(name) {
    if (!SAVE_NAME_PATTERN.test(name)) {
        throw SaveFormatError("unsafe or unsupported record name: '" + name + "'");
    }
    if (name === "checksums") {
        throw SaveFormatError("record name 'checksums' is reserved");
    }
}

function readSaveName(reader, label) {
    const size = reader.readU64(label + " name length");
    const rawName = reader.read(size, label + " name");
    let name;
    try {
        name = new TextDecoder("utf-8", { fatal: true }).decode(rawName);
    } catch (exc) {
        throw SaveFormatError(label + " name is not UTF-8");
    }
    validateSaveName(name);
    return name;
}

function readSaveCount(reader, label) {
    const count = reader.readU64(label);
    if (count > Math.floor(reader.remaining() / (SAVE_U64_SIZE * 2))) {
        throw SaveFormatError("invalid " + label + ": " + count);
    }
    return count;
}

function parseSaveJson(data, label) {
    let text;
    try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(data);
    } catch (exc) {
        throw SaveFormatError(label + " is not UTF-8");
    }
    try {
        return JSON.parse(text);
    } catch (exc) {
        throw SaveFormatError(label + " is not valid JSON: " + (exc && exc.message ? exc.message : exc));
    }
}

function decodeSave(data) {
    const reader = new SaveReader(inflateSave(data));
    const recordCount = readSaveCount(reader, "record count");
    const records = {};
    const recordSizes = {};

    for (let index = 0; index < recordCount; index++) {
        const label = "record " + index;
        const name = readSaveName(reader, label);
        if (Object.prototype.hasOwnProperty.call(recordSizes, name)) {
            throw SaveFormatError("duplicate record name: '" + name + "'");
        }
        const payloadSize = reader.readU64(label + " payload length");
        const payload = reader.read(payloadSize, label + " payload");
        records[name] = parseSaveJson(payload, name + ".json");
        recordSizes[name] = payloadSize;
    }

    const marker = reader.read(1, "farm marker")[0];
    if (marker !== SAVE_FARM_MARKER) {
        throw SaveFormatError("unsupported farm marker: " + marker);
    }
    const farmSize = reader.readU64("farm data length");
    const farm = reader.read(farmSize, "farm data");

    const checksumCount = readSaveCount(reader, "checksum count");
    const checksums = [];
    const checksumNames = {};
    for (let index = 0; index < checksumCount; index++) {
        const name = readSaveName(reader, "checksum " + index);
        if (Object.prototype.hasOwnProperty.call(checksumNames, name)) {
            throw SaveFormatError("duplicate checksum name: '" + name + "'");
        }
        const value = reader.readU64("checksum " + index + " value");
        checksums.push([name, value]);
        checksumNames[name] = true;
    }

    if (reader.remaining()) {
        throw SaveFormatError("unexpected " + reader.remaining() + " trailing decoded bytes");
    }

    const recordNames = Object.keys(recordSizes);
    const checksumNameList = Object.keys(checksumNames);
    const missing = recordNames.filter(function (name) { return !Object.prototype.hasOwnProperty.call(checksumNames, name); }).sort();
    const extra = checksumNameList.filter(function (name) { return !Object.prototype.hasOwnProperty.call(recordSizes, name); }).sort();
    if (missing.length || extra.length) {
        throw SaveFormatError("checksum names do not match records (missing=" + missing + ", extra=" + extra + ")");
    }
    for (let i = 0; i < checksums.length; i++) {
        const name = checksums[i][0];
        const value = checksums[i][1];
        if (value !== recordSizes[name]) {
            throw SaveFormatError("checksum for '" + name + "' is " + value + ", expected " + recordSizes[name]);
        }
    }

    return { records: records, farm: farm, checksums: checksums };
}

const FARM_TERRAIN_GROUND = 0;
const FARM_TERRAIN_WATER = 1;
const FARM_TERRAIN_LAVA = 2;
const FARM_TERRAIN_NONE = 3;
const FARM_GROUND_GRASS = 0;
const FARM_GROUND_DIRT = 1;
const FARM_GROUND_SOIL = 2;
const FARM_GROUND_RIVER_BANK = 3;

function decodeFarmTerrain(farmBytes, sizeX, sizeY) {
    const dirt = [];
    const soil = [];
    const wetSoil = [];
    if (!farmBytes || !sizeX || !sizeY) {
        return { dirt, soil, wetSoil };
    }

    let offset = 0;
    let x = 0;
    let y = -2;
    while (offset < farmBytes.length) {
        y += 2;
        if (y >= sizeY) {
            y = 0;
            x += 2;
        }
        if (x >= sizeX) break;

        const terrainKind = farmBytes[offset++];
        if (terrainKind === FARM_TERRAIN_GROUND) {
            if (offset + 3 > farmBytes.length) break;
            const groundKind = farmBytes[offset++];
            const watered = farmBytes[offset++] === 1;
            offset++;
            if (groundKind === FARM_GROUND_DIRT) {
                dirt.push([x, y]);
            } else if (groundKind === FARM_GROUND_SOIL) {
                soil.push([x, y]);
                if (watered) wetSoil.push([x, y]);
            }
        } else if (
            terrainKind !== FARM_TERRAIN_WATER
            && terrainKind !== FARM_TERRAIN_LAVA
            && terrainKind !== FARM_TERRAIN_NONE
        ) {
            break;
        }
    }

    return { dirt, soil, wetSoil };
}

function pushUniqueLayoutCoords(layout, itemIndex, coords) {
    if (!coords.length || itemIndex == null) return 0;
    layout.none ??= {};
    layout.none[itemIndex] ??= [];
    const bucket = layout.none[itemIndex];
    const seen = new Set(bucket.map(([x, y]) => x + "," + y));
    let added = 0;
    coords.forEach(function ([x, y]) {
        const key = x + "," + y;
        if (seen.has(key)) return;
        seen.add(key);
        bucket.push([x, y]);
        added++;
    });
    return added;
}

function applyFarmTerrainToLayout(layout, farmBytes, farmRecord) {
    const terrain = decodeFarmTerrain(farmBytes, farmRecord?.size_x, farmRecord?.size_y);
    let added = 0;
    added += pushUniqueLayoutCoords(layout, objSoilIndex.exterior, terrain.dirt);
    added += pushUniqueLayoutCoords(layout, objSoilIndex.soil, terrain.soil);
    added += pushUniqueLayoutCoords(layout, objSoilIndex.wetSoil, terrain.wetSoil);
    return { added, dirt: terrain.dirt.length, soil: terrain.soil.length, wetSoil: terrain.wetSoil.length };
}

function findSaveObjectRecursive(obj, fnMatch) {
    if (obj && typeof obj === 'object') {
        if (fnMatch(obj)) {
            return obj;
        }
        for (const key in obj) {
            const found = findSaveObjectRecursive(obj[key], fnMatch);
            if (found) {
                return found;
            }
        }
    }
    return false;
}

function getSaveRecord(value, strPath, jsonBlocks, fnMatch, fnPick = (found) => found) {
    if (value) {
        return value;
    }

    console.log(`Save file key not found directly: ${strPath}. Starting recursive search`);
    const found = findSaveObjectRecursive(jsonBlocks, fnMatch);
    if (found) {
        console.log(`Recursive search found ${strPath}`);
        return fnPick(found);
    }

    console.log(`Recursive search could not find ${strPath}`);
    return false;
}

function objNPC(obj) {
    return getSaveRecord(obj?.npcs, 'npcs', obj,
        (o) => typeof o.adeline === 'object' && o.adeline !== null && 'gifts_given' in o.adeline);
}

function objMUSEUM(obj) {
    return getSaveRecord(obj?.gamedata?.museum_progress, 'gamedata.museum_progress', obj,
        (o) => typeof o.museum_progress === 'object' && o.museum_progress !== null,
        (o) => o.museum_progress);
}

function objPLAYER(obj) {
    return getSaveRecord(obj?.player, 'player', obj,
        (o) => typeof o.skill_xp === 'object' && o.skill_xp !== null);
}

function objGAMEDATA(obj) {
    return getSaveRecord(obj?.gamedata, 'gamedata', obj,
        (o) => typeof o.t2_world_facts === 'object' && o.t2_world_facts !== null);
}

function objGAMESTATS(obj) {
    return getSaveRecord(obj?.game_stats, 'game_stats', obj,
        (o) => typeof o.cosmetic_worn === 'object' && o.cosmetic_worn !== null);
}

function cleanForWrapped(jsonBlocks) {

    var objInfoPlayer = objPLAYER(jsonBlocks);
    var objInfoGameData = objGAMEDATA(jsonBlocks);
    var objInfoGameStats = objGAMESTATS(jsonBlocks);

    var arrPlayerKeys = ['birthday', 'name', 'farm_name', 'inbox', 'recipe_unlocks', 'recipes_created', 'skill_xp', 'items_sold', 'stats'];
    var arrPlayerStatsKeys = ['base_stamina', 'free_baths', 'perks_active'];
    var arrGamedataKeys = ['playtime', 'lost_items', 't2_world_facts'];
    var arrGamestatsKeys = ['animal_eod_statuses', 'chicken_statue_uses', 'bugs_missed', 'bugs_caught', 'cutscenes_skipped', 'enemies_killed', 'dives', 'fish_caught', 'fish_missed', 'forageable_harvests', 'furniture_placed', 'gifts_given', 'items_eaten', 'manual_saves', 'menu_opens', 'perk_acquirements', 'purchases', 'tree_harvests', 'wishing_well_uses', 'set_completions', 'renown_level_ups', 'faints', 'deaths', 'npcs_spoken_to', 'end_of_day_balance', 'end_of_day_stats', 'bedtimes', 'perks', 'items_sold_each_day', 'location_visits'];

    for (let key in objInfoPlayer) {
        if (!arrPlayerKeys.includes(key)) {
            delete objInfoPlayer[key];
        }
        if (key == 'stats') {
            for (let keyStats in objInfoPlayer[key]) {
                if (!arrPlayerStatsKeys.includes(keyStats)) {
                    delete objInfoPlayer[key][keyStats];
                }
            }
        }
    }

    for (let key in objInfoGameData) {
        if (!arrGamedataKeys.includes(key)) {
            delete objInfoGameData[key];
        }
        if (key == 't2_world_facts') {
            for (let keyFacts in objInfoGameData[key]) {
                if (!(keyFacts.endsWith("_level") || keyFacts.endsWith("_was_last_spoken_to") || keyFacts === 'date_time')) {
                    delete objInfoGameData[key][keyFacts];
                }
            }
        }
    }

    for (let key in objInfoGameStats) {
        if (!arrGamestatsKeys.includes(key)) {
            delete objInfoGameStats[key];
        }
    }

    var jsonWrapped = {
        'player': objInfoPlayer,
        'gamedata': objInfoGameData,
        'game_stats': objInfoGameStats,
    }

    localStorage.setItem('mistria_wrapped', JSON.stringify(jsonWrapped));
}

function extractAlmanacKeys(arrKeys) {
    if (!arrKeys) return false;
    return objBuild.almanacItems.filter(strItemKey => arrKeys.includes(strItemKey));
}

function extractGiftKeys(objNpcs) {
    if (typeof objNpcs === 'object') {
        let arrGivenGifts = [];
        for (const [npcname, value] of Object.entries(objNpcs)) {
            for (const [key, strItemKey] of Object.entries(objNpcs[npcname]['gifts_given'])) {
                if (objTabs.gifts.categories[npcname]['subcategories']['liked']['items'].includes(strItemKey) || objTabs.gifts.categories[npcname]['subcategories']['loved']['items'].includes(strItemKey)) {
                    arrGivenGifts.push(`${npcname}_${strItemKey}`);
                }
            }
        }
        return arrGivenGifts;
    } else {
        return false;
    }
}

function datePhotoEntries(jsonBlocks) {
    const history = objPLAYER(jsonBlocks)?.date_history;
    const photoRecord = jsonBlocks?.date_photos;
    const photos = Array.isArray(photoRecord) ? photoRecord : photoRecord?.photos;
    if (!Array.isArray(history) && !Array.isArray(photos)) return false;
    return [
        ...(Array.isArray(history) ? history : []),
        ...(Array.isArray(photos) ? photos : []),
    ];
}

function extractDatePhotoKeys(arrDateHistory) {
    if (!Array.isArray(arrDateHistory)) return false;
    const objPhotoItems = objTabs.dates.info.photo_items;
    return arrDateHistory
        .filter((objDate) => objDate?.npc in objTabs.dates.categories && objDate?.date in objPhotoItems)
        .map((objDate) => `${objDate.npc}_${objPhotoItems[objDate.date]}`);
}

function extractAnimalData(objPlayerData) {

    const arrAnimalHouses = {
        'coop': ['capybara', 'duck', 'chicken', 'rabbit'],
        'barn': ['alpaca', 'cow', 'horse', 'sheep'],
    }

    const getHouse = animal => Object.entries(arrAnimalHouses).find(([_, animals]) => animals.includes(animal))?.[0];

    if (typeof objPlayerData === 'object') {
        var arrAnimalsData = [];
        Object.entries(objPlayerData['animal_variant_unlocks']).forEach(([strItemKey, arrAnimals]) => {
            const strRequiredHousing = getHouse(strItemKey);
            const hasRequiredHousing = objPlayerData['items_acquired'].some(item => ["small", "medium", "large"].some(size => item.startsWith(`${size}_${strRequiredHousing}`)));
            if (!hasRequiredHousing) {
                return;
            }
            var arrVariants = arrAnimals.map(function (x) { return `${strItemKey}_${x}`; });
            arrAnimalsData.push(...arrVariants);
        });
        Object.entries(objPlayerData['animal_cosmetic_unlocks']).forEach(([strItemKey, arrAnimals]) => {
            var arrVariants = arrAnimals.map(function (x) { return `${strItemKey}_${x}`; });
            arrAnimalsData.push(...arrVariants);
        });

        var arrVariants = objPlayerData['pet_cosmetic_sets_unlocked'].map(function (x) { return `pets_${x}`; });
        arrAnimalsData.push(...arrVariants);

        var arrPetSkins = objPlayerData['items_acquired'].filter(strItemKey => strItemKey.startsWith("pet_skin_"));
        arrAnimalsData.push(...arrPetSkins);
        return arrAnimalsData;
    } else {
        return false;
    }
}

function extractPerksData(objPlayerData, boolDisabled = false) {
    if (typeof objPlayerData === 'object') {
        if (!boolDisabled) {
            return objPlayerData['perks'];
        } else {
            return Object.keys(objPlayerData['stats']['perks_active']).filter(key => objPlayerData['stats']['perks_active'][key] === false);
        }

    } else {
        return false;
    }
}

function isSaveLocation(obj, strLocationID) {
    return !!obj && typeof obj === 'object' && 'size_x' in obj && obj['location_id'] === strLocationID;
}

function objLOCATION(obj, strLocationID) {
    const direct = obj?.[strLocationID];
    if (isSaveLocation(direct, strLocationID)) {
        return direct;
    }
    return false;
    if (isSaveLocation(obj?.farm, 'farm')) {
        console.log(`Save file has no ${strLocationID} location`);
        return false;
    }
    return getSaveRecord(false, strLocationID, obj, (o) => isSaveLocation(o, strLocationID));
}

function copyClipboard(objElem, strText) {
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

function openJsonPopup() {
    $('#extracting_alert').removeClass('show').removeClass('green').removeClass('yellow');
    $('#json_alert').removeClass('show').removeClass('green').removeClass('yellow');
    $('#json_button_popup').show();
}

function tryParseJson(str) {
    try {
        return JSON.parse(str);
    } catch (e) {
        return undefined;
    }
}

const ARROW_RIGHT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="15.9" viewBox="0 0 16 15.9">
    <path d="M2985.922-7255h-.083l-.017,0h-.01l-.018,0h-.009l-.019,0h-.008l-.02,0h-.008l-.019,0-.009,0-.018,0-.01,0a.056.056,0,0,1-.016,0l-.012,0-.014,0-.014,0-.011,0-.017,0-.008,0-.02-.006-.006,0-.021-.009h0l-.023-.01h0l-.014-.005h0l-.01,0h0l-.012,0-.007,0a.072.072,0,0,1-.017-.008l-.014-.007-.009,0-.021-.012h0a1.147,1.147,0,0,1-.257-.194l-6.82-6.9a1.129,1.129,0,0,1,.008-1.6,1.129,1.129,0,0,1,1.6.009l4.888,4.943v-11a1.131,1.131,0,0,1,1.129-1.129,1.131,1.131,0,0,1,1.13,1.129v10.993l4.889-4.94a1.128,1.128,0,0,1,1.6-.009,1.129,1.129,0,0,1,.008,1.6l-6.8,6.88a1.235,1.235,0,0,1-.108.1l0,0-.012.009,0,0h0l-.008.005-.009.007,0,0-.011.008s0,0-.006,0l-.005,0-.013.009,0,0h0l0,0-.014.009h0l0,0,0,0a1.089,1.089,0,0,1-.135.072h0a.144.144,0,0,1-.022.01l0,0-.02.008-.009,0-.016.006-.013,0-.012,0-.016.005-.009,0-.019.006h-.006l-.021.006h0l-.023.005h0l-.024.005h0l-.024,0h0l-.024,0h0l-.024,0h0l-.022,0h-.007l-.02,0h-.137Z"
        transform="translate(7271.001 2993.899) rotate(-90)" fill="#242424" />
</svg>`;

const SORT_LABELS = { az: 'Alphabetical (A-Z)', za: 'Alphabetical (Z-A)' };

function sortLabel(strSort) {
    return SORT_LABELS[strSort] || 'In game';
}

function sameArray(arr1, arr2) {
    return arr1.length === arr2.length && arr1.every((value, index) => value === arr2[index]);
}

function cloneJson(value) {
    return typeof value === 'undefined' ? value : JSON.parse(JSON.stringify(value));
}

function snapshotTrackerData() {
    const objData = {};
    arrTabs.forEach(function (strTab) {
        if (strTab in objMistriaData) {
            objData[strTab] = [...objMistriaData[strTab]];
        }
    });
    objData.options = [...objMistriaData.options];
    objData.favorites = [...objMistriaData.favorites];
    if ('sort' in objMistriaData) {
        objData.sort = objMistriaData.sort;
    }
    if ('tab' in objMistriaData) {
        objData.tab = objMistriaData.tab;
    }
    return objData;
}

function snapshotPlannerData(objPlanner, bolDeepCopy = true) {
    const copy = bolDeepCopy ? cloneJson : (value) => value;
    const objData = {
        options: [...(objPlanner.options || [])],
        activeLocation: objPlanner.activeLocation || 'farm',
        locations: copy(objPlanner.locations || {}),
    };
    ['season', 'house_upgrade', 'farmhouse_design', 'multiplier', 'offsetCanvas', 'layout'].forEach((key) => {
        if (key in objPlanner) {
            objData[key] = copy(objPlanner[key]);
        }
    });
    return objData;
}

function compareData(kind, objNewData) {
    let bolChangesDetected = false;
    const arrChanges = [];
    const addRow = (strLabel, oldValue, newValue, bolChanged) => {
        const strRow = `${strLabel}: ${oldValue} ${ARROW_RIGHT_SVG} ${newValue}`;
        if (bolChanged) {
            bolChangesDetected = true;
            arrChanges.push(`<b>${strRow}</b>`);
        } else {
            arrChanges.push(strRow);
        }
    };
    const addStatus = (strLabel, bolChanged) => {
        if (bolChanged) {
            bolChangesDetected = true;
            arrChanges.push(`<b>${strLabel}: changed</b>`);
        } else {
            arrChanges.push(`${strLabel}: unchanged`);
        }
    };

    switch (kind) {
        case 'tracker': {
            const objOldData = snapshotTrackerData();

            arrTabs.forEach(function (strTab) {
                if (strTab in objMistriaData) {
                    objNewData[strTab] = [...new Set(objNewData[strTab])];
                }
                objOldData[strTab]?.sort();
                objNewData[strTab]?.sort();
            });
            objNewData.options = [...new Set(objNewData.options)];

            arrTabs.forEach(function (strTab) {
                addRow(capitalizeFirstLetter(strTab), objOldData[strTab].length, objNewData[strTab].length,
                    !sameArray(objOldData[strTab], objNewData[strTab]));
            });
            addRow('Layout toggles', objOldData.options.length, objNewData.options.length,
                !sameArray(objOldData.options, objNewData.options));

            const strOldSort = sortLabel(objOldData.sort);
            const strNewSort = sortLabel(objNewData.sort);
            addRow('Sort settings', strOldSort, strNewSort, strOldSort !== strNewSort);
            break;
        }
        case 'planner': {
            const objPlannerCurrent = (typeof objMistriaDataPlanner !== 'undefined' && objMistriaDataPlanner)
                ? objMistriaDataPlanner
                : (readLocalStorageValue('mistria_data_planner') || {});
            const objOldData = snapshotPlannerData(objPlannerCurrent, false);

            if (!Array.isArray(objNewData.options)) {
                objNewData.options = [];
            }

            addRow('Season', objOldData.season, objNewData.season, objOldData.season !== objNewData.season);
            addRow('House Upgrade', objOldData.house_upgrade, objNewData.house_upgrade,
                objOldData.house_upgrade !== objNewData.house_upgrade);

            const oldDesign = objOldData.farmhouse_design || 'stone_cottage';
            const newDesign = objNewData.farmhouse_design || 'stone_cottage';
            if (oldDesign === newDesign) {
                arrChanges.push(`House design: ${newDesign}`);
            } else {
                addRow('House design', oldDesign, newDesign, true);
            }

            addRow('Zoom', objOldData.multiplier, objNewData.multiplier, objOldData.multiplier !== objNewData.multiplier);

            const strOldOffset = JSON.stringify(objOldData.offsetCanvas);
            const strNewOffset = JSON.stringify(objNewData.offsetCanvas);
            addRow('Map offset', strOldOffset, strNewOffset, strOldOffset !== strNewOffset);

            addStatus('Layout', JSON.stringify(objOldData.layout) !== JSON.stringify(objNewData.layout));

            if (
                JSON.stringify(objOldData.locations) !== JSON.stringify(objNewData.locations || {}) ||
                objOldData.activeLocation !== (objNewData.activeLocation || 'farm')
            ) {
                bolChangesDetected = true;
                arrChanges.push(`<b>Rooms and surfaces: changed</b>`);
            }

            addRow('Layout toggles', objOldData.options.length, objNewData.options.length,
                !sameArray(objOldData.options, objNewData.options));
            break;
        }
    }

    return [bolChangesDetected, bolChangesDetected ? arrChanges : [], objNewData];
}

function deleteData() {
    $('#accept_delete_data').show();

    $('#popup-delete-data').off('click').on('click', function () {
        localStorage.clear();
        window.location.reload();
    });
}

const SITE_BACKUP_FORMAT = 'mistria_site_backup';
const SITE_BACKUP_VERSION = 1;
function readLocalStorageValue(key) {
    const raw = localStorage.getItem(key);
    if (raw === null) return undefined;
    try {
        return JSON.parse(raw);
    } catch (e) {
        return raw;
    }
}

function collectSiteLocalStorage() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        data[key] = readLocalStorageValue(key);
    }
    return data;
}

function flushCurrentPageData() {
    const strPage = $('#json_button_popup').attr('data-page');
    try {
        if (strPage === 'planner' && typeof saveDataPlanner === 'function') {
            saveDataPlanner();
        }
        if (strPage === 'tracker' && typeof saveData === 'function') {
            saveData();
        }
    } catch (e) {
    }
}

function buildSiteBackup() {
    return {
        format: SITE_BACKUP_FORMAT,
        version: SITE_BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        data: collectSiteLocalStorage(),
    };
}

function getBackupPayload(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    if (obj.format === SITE_BACKUP_FORMAT && obj.data && typeof obj.data === 'object') {
        return obj.data;
    }
    if ('mistria_data' in obj || 'mistria_data_planner' in obj || 'mistria_wrapped' in obj || 'mistria_table' in obj) {
        return obj;
    }
    return null;
}

function detectSettingsJsonKind(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 'unknown';
    if (getBackupPayload(obj)) return 'backup';
    if ('layout' in obj && typeof obj.layout === 'object') return 'planner';
    if ('schema_version' in obj && ('season' in obj || 'house_upgrade' in obj || 'activeLocation' in obj)) {
        return 'planner';
    }
    const trackerHints = ['gifts', 'museum', 'almanac', 'scrolls', 'animals', 'customization', 'perks', 'perks_disabled', 'dates', 'favorites'];
    if (trackerHints.some((key) => key in obj)) return 'tracker';
    if (typeof arrTabs !== 'undefined' && arrTabs.some((tab) => tab in obj)) return 'tracker';
    return 'unknown';
}

function writeLocalStorageEntry(key, value) {
    if (typeof value === 'undefined') return;
    if (value === null) {
        localStorage.removeItem(key);
        return;
    }
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
}

function applySiteBackup(objBackup) {
    const data = getBackupPayload(objBackup);
    if (!data) return false;
    Object.entries(data).forEach(([key, value]) => writeLocalStorageEntry(key, value));
    return true;
}

function applyLegacyTrackerData(objNewData) {
    writeLocalStorageEntry('mistria_data', objNewData);
    if (typeof objMistriaData !== 'undefined' && typeof saveData === 'function') {
        objMistriaData = objNewData;
        arrTabs.forEach(function (strTab) {
            if (strTab in objMistriaData) {
                objMistriaData[strTab] = new Set(objMistriaData[strTab]);
            } else {
                objMistriaData[strTab] = new Set(objMistriaDataDefault[strTab]);
            }
        });
        objMistriaData.options = ('options' in objMistriaData ? new Set(objMistriaData.options) : new Set(objMistriaDataDefault.options));
        objMistriaData.favorites = ('favorites' in objMistriaData ? new Set(objMistriaData.favorites) : new Set());
        saveData();
    }
}

function applyLegacyPlannerData(objNewData) {
    writeLocalStorageEntry('mistria_data_planner', objNewData);
    if (typeof objMistriaDataPlanner !== 'undefined' && typeof saveDataPlanner === 'function') {
        objMistriaDataPlanner = objNewData;
        objMistriaDataPlanner.options = ('options' in objMistriaDataPlanner ? new Set(objMistriaDataPlanner.options) : new Set(objMistriaDataPlannerDefault.options));
        saveDataPlanner();
    }
}

function compareBackupData(objBackup) {
    const incoming = getBackupPayload(objBackup) || {};
    const current = collectSiteLocalStorage();
    const arrChanges = [];
    let bolChangesDetected = false;
    const keys = new Set([...Object.keys(current), ...Object.keys(incoming)]);

    keys.forEach((key) => {
        const before = current[key];
        const after = incoming[key];
        if (typeof after === 'undefined') return;
        const same = JSON.stringify(before) === JSON.stringify(after);
        const label = key.replace(/^mistria_/, '').replace(/_/g, ' ');
        if (same) {
            arrChanges.push(`${label}: unchanged`);
        } else {
            bolChangesDetected = true;
            arrChanges.push(`<b>${label}: will be updated</b>`);
        }
    });

    if (!arrChanges.length) {
        arrChanges.push('No site data found in this file');
    }

    return [bolChangesDetected, arrChanges, objBackup];
}

function downloadJsonFile(objData, strFilename) {
    const element = document.createElement('a');
    element.setAttribute(
        'href',
        'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(objData, undefined, 4)),
    );
    element.setAttribute('download', strFilename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
}

function saveJson(objParsed) {
    const kind = detectSettingsJsonKind(objParsed);
    if (kind === 'unknown') {
        $('#json_alert').addClass('show');
        $('#json_alert .info').html('Unrecognized JSON. Use a site backup, or an older tracker/planner export.');
        return;
    }

    let bolChangesDetected;
    let arrChanges;
    let objNewData;
    if (kind === 'backup') {
        [bolChangesDetected, arrChanges, objNewData] = compareBackupData(objParsed);
    } else {
        [bolChangesDetected, arrChanges, objNewData] = compareData(kind, objParsed);
    }

    $('#accept_changes').show();
    $('#changes').html(arrChanges.map((c) => `<li>${c}</li>`).join(''));

    $('#popup-accept').off('click').on('click', function () {
        if (objImportedSave) {
            cleanForWrapped(objImportedSave);
        }

        if (kind === 'backup') {
            applySiteBackup(objNewData);
        } else if (kind === 'tracker') {
            applyLegacyTrackerData(objNewData);
        } else if (kind === 'planner') {
            applyLegacyPlannerData(objNewData);
        }

        window.location.reload();
    });
}

function saveAsJsonFile() {
    flushCurrentPageData();
    const backup = buildSiteBackup();
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = String(now.getFullYear());
    downloadJsonFile(backup, `mistia_app_backup_${dd}${mm}${yyyy}.json`);
    $('#json_alert').removeClass('show').removeClass('yellow').addClass('show').addClass('green');
    $('#json_alert .info').html('Saved full site backup (tracker, planner, and other local data)');
}

function importSettingsJsonFile(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;

    $('#json_alert').removeClass('show').removeClass('green').removeClass('yellow');
    $('#json_alert .info').html('');

    const reader = new FileReader();
    reader.onload = function () {
        const objParsed = tryParseJson(String(reader.result || ''));
        if (typeof objParsed === 'undefined') {
            $('#json_alert').addClass('show');
            $('#json_alert .info').html('JSON file is invalid');
            event.target.value = '';
            return;
        }

        saveJson(objParsed);
        event.target.value = '';
    };
    reader.onerror = function () {
        $('#json_alert').addClass('show');
        $('#json_alert .info').html('Could not read JSON file');
        event.target.value = '';
    };
    reader.readAsText(file);
}

$(document).on('change', '#settings_json_input', importSettingsJsonFile);

const HOUSE_UPGRADE_BY_SIZE = {
    small: 0,
    large: 1,
    large_west: 2,
    large_west_east: 3,
};

const FARMHOUSE_DESIGN_IDS = new Set([
    'stone_cottage',
    'adobe_one',
    'adobe_two',
    'adobe_three',
    'leafy_cottage_one',
    'leafy_cottage_two',
    'leafy_cottage_three',
    'timbered_one',
    'timbered_two',
    'timbered_three',
    'victorian_one',
    'victorian_two',
    'victorian_three',
]);

function houseUpgradeFromPlayer(player) {
    if (!player) return null;
    if (player.upper_floor) return 4;
    if (Object.prototype.hasOwnProperty.call(HOUSE_UPGRADE_BY_SIZE, player.size_upgrade)) {
        return HOUSE_UPGRADE_BY_SIZE[player.size_upgrade];
    }
    return null;
}

function farmhouseDesignFromPlayer(player) {
    const design = player?.home_variant;
    return FARMHOUSE_DESIGN_IDS.has(design) ? design : null;
}

function dragonStatueRepaired(jsonBlocks) {
    const game = objGAMEDATA(jsonBlocks);
    const facts = game?.t2_world_facts;
    if (facts && Number(facts.progression_repaired_dragon_shrine) > 0) return true;
    const history = game?.scene_history;
    return Array.isArray(history) && history.includes('the_unusual_tree_pt_1');
}

function extractPlannerData(jsonBlocks, strLocation) {

    const inferSoilUnderCrops = strLocation !== 'farm';
    const intCurrentlyDrawingSoil = objMistriaDataPlanner.options.has('mode_wet') ? objSoilIndex.wetSoil : objSoilIndex.soil;

    const directions = ['east', 'north', 'west', 'south'];
    const objLocation = objLOCATION(jsonBlocks, strLocation);
    let objLayout = {};
    let setItemsSkipped = new Set();
    let intCountTotal = 0;

        if (objLocation) {
        const importPlannerObjects = (objectList, originX, originY) => {
        objectList.forEach(function (objItem) {

            const strItemKey = objItem['object_id'];

            if (!(strItemKey in objItemKeyDict)) {
                setItemsSkipped.add(strItemKey)
                return;
            }

            const intItemIndex = objItemKeyDict[strItemKey][0];

            let strDirection = false;
            let strColor = false;

            let x = originX + Number(objItem['top_left_x']);
            let y = originY + Number(objItem['top_left_y']);

            if (inferSoilUnderCrops && objSpriteCategories.crops.includes(intItemIndex)) {
                objLayout.none ??= {};
                objLayout.none[objSoilIndex.soil] ??= [];
                objLayout.none[objSoilIndex.soil].push([x, y]);
                if (intCurrentlyDrawingSoil === objSoilIndex.wetSoil) {
                    objLayout.none[objSoilIndex.wetSoil] ??= [];
                    objLayout.none[objSoilIndex.wetSoil].push([x, y]);
                }
            }

            if (itemUsesTreeFootprint(intItemIndex)) {
                x = x + 2;
                y = y + 2;
            }

            if (typeof objItem["cardinal_index"] !== 'undefined') {
                strDirection = directions[objItem["cardinal_index"]];
            }
            if (typeof objItem["variant"] !== 'undefined' && objBuild.objVariants[strItemKey]) {
                strColor = objBuild.objVariants[strItemKey][objItem["variant"]];
            }
            if (
                !strColor
                && typeof objItem["variant_idx"] === 'number'
                && typeof sprites !== 'undefined'
                && sprites.hasSpriteVariants(objKeyItemDict[intItemIndex].at(-1))
            ) {
                strColor = `v${Math.min(99, Math.max(0, Math.round(objItem["variant_idx"] * 100)))}`;
            }

            if (!strDirection) {
                strDirection = 'none';
            }
            if (!strColor) {
                strColor = 'none';
            }

            let strDirection_Color = 'none';

            if (strColor !== 'none' && strDirection !== 'none') {
                strDirection_Color = strDirection + '_' + strColor;
            } else if (strColor !== 'none') {
                strDirection_Color = strColor;
            } else if (strDirection !== 'none') {
                strDirection_Color = strDirection;
            }

            if (!(strDirection_Color in objLayout)) {
                objLayout[strDirection_Color] = {}
            }

            if (!(intItemIndex in objLayout[strDirection_Color])) {
                objLayout[strDirection_Color][intItemIndex] = []
            }
            objLayout[strDirection_Color][intItemIndex].push([x, y]);
            intCountTotal++;

            const nested = objItem.sub_grid_blob?.object_list;
            if (nested?.length) importPlannerObjects(nested, x, y);
        });
        };
        importPlannerObjects(objLocation['object_list'], 0, 0);

        return [objLayout, intCountTotal, setItemsSkipped];
    }
    return [false];
}

const PLANNER_SURFACE_LOCATIONS = {
    farmhouse: 'player_home',
    farmhouse_north: 'player_home_north',
    farmhouse_east: 'player_home_east',
    farmhouse_west: 'player_home_west',
    farmhouse_upper: 'player_home_upper_central',
    farmhouse_east_upper: 'player_home_upper_east',
    farmhouse_west_upper: 'player_home_upper_west',
};
const PLANNER_LOCATION_MAP = { farm: 'farm', ...PLANNER_SURFACE_LOCATIONS };
function extractTrackerImport(jsonBlocks) {
    const player = objPLAYER(jsonBlocks);
    const objExtracted = {
        gifts: extractGiftKeys(objNPC(jsonBlocks)) || false,
        museum: objMUSEUM(jsonBlocks) || false,
        almanac: extractAlmanacKeys(player?.['items_acquired']) || false,
        scrolls: player?.['morning_recipe_unlocks'] || false,
        animals: extractAnimalData(player) || false,
        customization: player?.['cosmetic_unlocks'] || false,
        perks: extractPerksData(player) || false,
        perks_disabled: extractPerksData(player, true) || false,
        dates: extractDatePhotoKeys(datePhotoEntries(jsonBlocks)),
    };

    const objData = snapshotTrackerData();
    const arrFound = [];
    const arrMissing = [];
    arrTabs.forEach(function (strTab) {
        if (objExtracted[strTab]) {
            arrFound.push(`${objExtracted[strTab].length} ${strTab} items were found`);
            objData[strTab] = [...new Set(objExtracted[strTab])];
        } else {
            arrMissing.push(strTab);
        }
    });

    return { data: objData, found: arrFound, missing: arrMissing };
}

function extractPlannerImport(jsonBlocks, farmBin) {
    const objData = snapshotPlannerData(objMistriaDataPlanner);
    objData.schema_version = 2;

    const setItemsSkipped = new Set();
    let intImportedLocations = 0;
    let intImportedItems = 0;
    let farmTerrainInfo = null;
    Object.entries(PLANNER_LOCATION_MAP).forEach(([plannerLocation, saveLocation]) => {
        const [layout, countTotal, skipped] = extractPlannerData(jsonBlocks, saveLocation);
        if (!layout) return;
        objData.layout[intSaveSlot][plannerLocation] = layout;
        intImportedLocations++;
        intImportedItems += countTotal;
        skipped.forEach(item => setItemsSkipped.add(item));
    });
    const farmRecord = objLOCATION(jsonBlocks, 'farm');
    if (farmRecord && farmBin) {
        objData.layout[intSaveSlot].farm ??= {};
        farmTerrainInfo = applyFarmTerrainToLayout(
            objData.layout[intSaveSlot].farm,
            farmBin,
            farmRecord,
        );
        intImportedItems += farmTerrainInfo.added;
    }
    const objInfoGameData = objGAMEDATA(jsonBlocks);

    const arrSeasons = ['spring', 'summer', 'fall', 'winter'];
    const intSeason = objInfoGameData['t2_world_facts']['season'];
    objData.season = arrSeasons[Math.floor(((intSeason / 86400)) / 28)];

    const player = objPLAYER(jsonBlocks);
    const houseUpgrade = houseUpgradeFromPlayer(player);
    const farmhouseDesign = farmhouseDesignFromPlayer(player);
    if (houseUpgrade !== null) objData.house_upgrade = houseUpgrade;
    if (farmhouseDesign) objData.farmhouse_design = farmhouseDesign;
    const statueRepaired = dragonStatueRepaired(jsonBlocks);
    if (statueRepaired) {
        if (!objData.options.includes('mode_repaired_statue')) {
            objData.options.push('mode_repaired_statue');
        }
    } else {
        objData.options = objData.options.filter(option => option !== 'mode_repaired_statue');
    }
    const findSurfaceItem = (kind, style) => {
        const entries = Object.entries(objRoomPlanner?.surfaces?.[kind] || {});
        return entries.find(([, surface]) => surface.style === style)?.[0];
    };
    Object.entries(PLANNER_SURFACE_LOCATIONS).forEach(([plannerLocation, saveLocation]) => {
        objData.locations[plannerLocation] ??= {};
        const flooringStyle = player?.floorings?.[saveLocation]?.flooring;
        const wallpaperStyle = player?.wallpapers?.[saveLocation]?.wallpaper;
        const flooringItem = findSurfaceItem('flooring', flooringStyle);
        const wallpaperItem = findSurfaceItem('wallpaper', wallpaperStyle);
        if (flooringItem) objData.locations[plannerLocation].flooring = flooringItem;
        if (wallpaperItem) objData.locations[plannerLocation].wallpaper = wallpaperItem;
    });

    const ok = !!(intImportedLocations || (farmTerrainInfo && farmTerrainInfo.added));
    const arrFound = [];
    if (ok) {
        if (intImportedLocations) {
            arrFound.push(`${intImportedItems} items were found across ${intImportedLocations} locations`);
        }
        if (farmTerrainInfo && (farmTerrainInfo.dirt || farmTerrainInfo.soil)) {
            const terrainParts = [];
            if (farmTerrainInfo.dirt) terrainParts.push(`${farmTerrainInfo.dirt} dirt path tiles`);
            if (farmTerrainInfo.soil) terrainParts.push(`${farmTerrainInfo.soil} tilled soil tiles`);
            arrFound.push(`Farm terrain: ${terrainParts.join(', ')}`);
        }
        if (houseUpgrade !== null) {
            arrFound.push(`House upgrade ${houseUpgrade + 1}${farmhouseDesign ? `, ${farmhouseDesign}` : ''}`);
        }
        arrFound.push(statueRepaired ? 'Dragon statue is repaired' : 'Dragon statue is still broken');
        if (setItemsSkipped.size) {
            arrFound.push(`Some items couldn't be placed - ${[...setItemsSkipped].join(', ')}`)
        }
    }

    return { data: objData, found: arrFound, skipped: setItemsSkipped, ok };
}

function showMissingData(strText) {
    $('#extracting_alert').addClass('show');
    $('#extracting_alert .info').append(strText);
    $('#extracting_alert .info').append('</br>');
}

$(function () {
    $("#save_input").on("change", function (event) {
        $('#json_alert').removeClass('show').removeClass('green').removeClass('yellow');
        $('#json_alert .info').html('');
        $('#extracting_alert').removeClass('show').removeClass('green').removeClass('yellow');
        $('#extracting_alert .info').html('');
        objImportedSave = null;
        let file = event.target.files[0];
        if (!file) return;

        $("#json_button_popup").addClass("loading");

        let reader = new FileReader();
        reader.onload = function (e) {
            try {
                let arrayBuffer = e.target.result;
                let byteArray = new Uint8Array(arrayBuffer);
                const decodedSave = decodeSave(byteArray);
                let jsonBlocks = decodedSave.records;
                const farmBin = decodedSave.farm;

                $("#json_button_popup").removeClass("loading");

                if (jsonBlocks && Object.keys(jsonBlocks).length) {
                    const strPage = $('#json_button_popup').attr('data-page');
                    let arrFound = [];
                    let bolFullSuccess = false;
                    let objImportData = null;

                    switch (strPage) {
                        case "tracker": {
                            const result = extractTrackerImport(jsonBlocks);
                            arrFound.push(...result.found);
                            if (result.found.length) {
                                objImportData = result.data;
                            }
                            result.missing.forEach((strTab) => {
                                showMissingData(`Couldn't find ${strTab} data`);
                            });
                            bolFullSuccess = !result.missing.length;
                            break;
                        }
                        case "planner": {
                            const result = extractPlannerImport(jsonBlocks, farmBin);
                            if (result.ok) {
                                arrFound.push(...result.found);
                                objImportData = result.data;
                            } else {
                                showMissingData(`Couldn't find layout data`);
                            }
                            bolFullSuccess = result.ok && !result.skipped.size;
                            break;
                        }
                    }

                    objImportedSave = jsonBlocks;

                    if (arrFound.length && objImportData) {
                        $('#json_alert .info').html(`Data extraction was ${bolFullSuccess ? '' : 'partly'} succesful:</br>
                            ${arrFound.join('</br>')}`
                        );
                        $('#json_alert').addClass('show').addClass('yellow');
                        saveJson(objImportData);
                    } else {
                        $('#json_alert .info').html('Couldn\'t retrieve data')
                        $('#json_alert').addClass('show')
                    }

                } else {
                    $('#extracting_alert').addClass('show');
                    $('#extracting_alert .info').html('Failed to decode file');
                }

            } catch (err) {
                $('#json_button_popup').removeClass('loading');
                $('#extracting_alert').addClass('show');
                $('#extracting_alert .info').html("Failed to decode file:\n" + err);
                console.log(err)
            }
        };
        reader.readAsArrayBuffer(file);
    });
});
