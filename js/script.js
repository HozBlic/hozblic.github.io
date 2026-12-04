var objMistriaData;
var bolWakatimeInfoReady = false;
const SCRIPT_DIR = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'js/';
let promiseChartJs = null;

var objMistriaDataDefault = objBuild.objMistriaDataDefault;
// close menu on mobile by default
if ($(window).width() < 700) {
    objMistriaDataDefault.options.push('mode_collapse');
}
var arrTabs = objBuild.tabsOrder;

const minutesToTime = (minutes, bolOnlyH = false) => {
    if (!minutes) {
        return '0min'
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    let arrTime = [
        hours ? hours + 'h' : '',
        mins ? mins + 'min' : ''
    ];
    if (bolOnlyH) {
        arrTime = [
            hours ? hours + ' hours' : ''
        ];
    }

    return arrTime.join(' ');
    // return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const formatDate = (dateStr) => {
    const parts = dateStr.split('/');
    if (parts.length === 2) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthIdx = parseInt(parts[1], 10) - 1;
        return `${months[monthIdx] || parts[1]} ${parts[0].slice(2)}`;
    }
    const [year, month, day] = parts;
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}`;
};

const getMondaysSince = (startDateStr) => {
    const start = new Date(startDateStr);
    const today = new Date();

    const result = [];

    // move to next day (exclude start day)
    start.setDate(start.getDate() + 1);

    // move to first Monday after start
    const day = start.getDay();
    const offset = (8 - day) % 7;
    start.setDate(start.getDate() + offset);

    if (start > today) return [];

    const msPerWeek = 7 * 24 * 60 * 60 * 1000;
    const current = new Date(start);

    const format = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}/${m}/${d}`;
    };

    while (current <= today) {
        result.push(format(current));
        current.setTime(current.getTime() + msPerWeek);
    }

    return result;
};

const verticalLinePlugin = {
    getLinePosition(chart, pointIndex) {
        const meta = chart.getDatasetMeta(0);
        return meta.data[pointIndex].x;
    },

    renderVerticalLineBetween(chart, startIndex, endIndex, text) {
        const ctx = chart.ctx;
        const yScale = chart.scales.y;

        const startX = this.getLinePosition(chart, startIndex);
        const endX = this.getLinePosition(chart, endIndex);

        const middleX = (startX + endX) / 2;
        const lines = text.split('<br>');
        const lineHeight = 11;

        ctx.save();

        ctx.beginPath();
        ctx.setLineDash([2, 2]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#b6b6b6';

        ctx.moveTo(middleX, yScale.top + (lines.length - 1) * lineHeight);
        ctx.lineTo(middleX, yScale.bottom);

        ctx.stroke();

        // text
        ctx.fillStyle = '#b6b6b6';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        const offsetY = 5;

        lines.forEach((line, i) => {
            ctx.fillText(
                line.trim(),
                middleX,
                yScale.top - offsetY + i * lineHeight
            );
        });

        ctx.restore();
    },

    beforeDatasetsDraw(chart) {
        const config = chart.config._config;

        if (config.lineBetweenIndexes) {
            config.lineBetweenIndexes.forEach(item => {
                this.renderVerticalLineBetween(
                    chart,
                    item.start,
                    item.end,
                    item.text
                );
            });
        }
    }
};

function createChartConfig(objData) {
    const currentMonth = `${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    const labels = objData.labels.slice();
    const datasets = objData.datasets.map((dataset) => ({ ...dataset, data: dataset.data.slice() }));
    if (labels.length && !labels.includes(currentMonth)) {
        let [year, month] = labels.at(-1).split('/').map(Number);
        for (let guard = 0; guard < 24 && `${year}/${String(month).padStart(2, '0')}` !== currentMonth; guard++) {
            month += 1;
            if (month > 12) {
                month = 1;
                year += 1;
            }
            labels.push(`${year}/${String(month).padStart(2, '0')}`);
            datasets.forEach((dataset) => dataset.data.push(0));
        }
    }
    objData = { labels, datasets };

    let arrLineBetweenIndexes = [];

    let index = objData.labels.findIndex(str => str.startsWith('2026/05'));
    if (index !== -1) {
        arrLineBetweenIndexes.push({
            start: index,
            end: index,
            text: 'Farm <br> planner'
        },)
    }

    index = objData.labels.findIndex(str => str.startsWith('2026/07'));
    if (index !== -1) {
        arrLineBetweenIndexes.push({
            start: index,
            end: index,
            text: 'New engine <br> support'
        },)
    }
    index = objData.labels.findIndex(str => str.startsWith('2026/12'));
    if (index !== -1) {
        arrLineBetweenIndexes.push({
            start: index,
            end: index,
            text: 'Room <br> planner'
        },)
    }

    return {
        type: 'line',
        data: objData,
        lineBetweenIndexes: arrLineBetweenIndexes,
        plugins: [verticalLinePlugin],
        options: {
            clip: false,
            animation: false,
            responsive: true,
            maintainAspectRatio: false,
            tension: 0.2,
            borderWidth: 2,
            maxBarThickness: 30,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            elements: {
                point: {
                    radius: 0
                },
            },
            layout: {
                padding: {
                    top: 25,
                }
            },
            plugins: {
                legend: {
                    position: "right",
                    align: "middle",
                    maxWidth: ({ chart }) => chart.width * 0.9,
                    labels: {
                        font: {
                            size: 10
                        },
                        boxWidth: 30,
                        boxHeight: 10,
                    }
                },
                colorschemes: {
                    scheme: ["#ce5070", "#6b9080", "#fcab10", "#b6b6b650"]
                },
                tooltip: {
                    filter: function (tooltipItem) {
                        if (tooltipItem.dataset.label === 'Total') {
                            return true;
                        }

                        return tooltipItem.raw !== 0;
                    },
                    callbacks: {
                        title: items => items.length ? items[0].label : '',
                        label: ctx => `${ctx.dataset.label}: ${minutesToTime(ctx.raw)}`
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        font: {
                            size: 10
                        },
                        callback: function (value, index, ticks) {
                            const dateStr = this.chart.data.labels[value].split(" - ")[0];
                            return formatDate(dateStr);
                        }
                    }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    ticks: {
                        stepSize: 60,
                        font: {
                            size: 10
                        },
                        callback: function (value, index, ticks) {
                            return minutesToTime(value);
                        }
                    }
                },
            },
        }
    }
}

var objTips = {
    'price': 'Price',
    'museum_set': 'Museum Set',
    'recipe_source': 'Recipe Source',
    'ingredients': 'Ingredients',
    'size': 'Size',
    'rarity': 'Rarity',
    'location': 'Location',
    'season': 'Season',
    'weather': 'Weather',
    'time': 'Time',
    'spawn_condition': 'Spawn condition',
    'fishable': 'Fishing pole',
    'diveable': 'Diveable'
}

function createTip(strID, strItemKey, strTab, strBuff = false) {

    let strTableHTML = '';
    let bolDonatable = false;

    const objItem = objItems[strItemKey];

    if ('tip_extra' in objItem) {
        strTableHTML = '<table>';

        Object.entries(objTips).forEach(([strTipKey, strTipValue]) => {
            if (strTipKey in objItem['tip_extra']) {
                if (strTipKey == 'ingredients') {
                    strTableHTML += `<tr><td>${strTipValue}</td><td>`;
                    objItem['tip_extra'][strTipKey].forEach(function (objItem, index) {
                        if ('item' in objItem) {
                            intCount = objItem['count'];
                            strItemKeyTemp = objItem['item'];
                            strItemName = objItems[strItemKeyTemp]['name'];
                            strItemUrl = objItems[strItemKeyTemp]['url'];
                            strTableHTML += `<a href="https://fieldsofmistria.wiki.gg${strItemUrl}" title="${strItemName}"><img alt="${strItemName}.png" src="../images/items/${strItemKeyTemp}.png"></a><a href="https://fieldsofmistria.wiki.gg${strItemUrl}" title="${strItemName}">${strItemName}</a> (${intCount})<br>`;
                        }
                    });
                    strTableHTML = strTableHTML.substring(0, strTableHTML.length - 4); // remove last <br>
                    strTableHTML += `</td></tr>`;
                    return;
                }
                if (strTipKey === 'museum_set' && strTab !== 'table') {
                    bolDonatable = true;
                    if (strTab === 'museum') {
                        return;
                    }
                }
                strTableHTML += `<tr><td>${strTipValue}</td><td>${objItem['tip_extra'][strTipKey]}</td></tr>`;
            }
        });
        strTableHTML += '</table>';
    }

    let strChecked = '';
    if (objMistriaData.museum.has(strItemKey) && strTab !== 'table') {
        strChecked = 'checked';
    }

    let strDisabled = '';
    if (strTab === 'perks') {
        if (objMistriaData.perks.has(strItemKey)) {
            strChecked = 'checked';
        }

        if (objMistriaData.perks_disabled.has(strItemKey)) {
            strDisabled = 'disabled';
        }
    }

    let strNameLinkHTML = objItem['name'];
    if ('url' in objItem) {
        strNameLinkHTML = `<a target="_blank" href="https://fieldsofmistria.wiki.gg${objItem['url']}">${objItem['name']}</a>`;
    }

    let strTipHTML = `
        <div id="tip_${strID}" class="tip_wrap">
            <div class="tip">
                <div class="tip_name ${strChecked} ${strTab === 'perks' ? 'is_perk' : ''} ${strDisabled} ${bolDonatable ? 'donatable' : ''}">
                    ${strNameLinkHTML}
                    ${strTab === 'perks' ? '<img src="../images/tabs/fake_essence.png">' : ''}
                    ${bolDonatable ? '<img src="../images/tabs/museum.png">' : ''}
                </div>
                ${strBuff ? `<div class="tip_buff">${strBuff}</div>` : ''}
                ${'tip' in objItem ? `<div class="tip_info">${objItem['tip']}</div>` : ''}
                ${objItems['no_data'] ? 'No data available' : ''}
                ${strTableHTML}
            </div>
        </div>`;
    return strTipHTML.replaceAll('src="images/', 'src="../images/').trim();
}

function loadData() {
    objMistriaData = JSON.parse(localStorage.getItem('mistria_data'));

    if (objMistriaData === null) {
        objMistriaData = JSON.parse(JSON.stringify(objMistriaDataDefault));
    }

    // convert arrays to sets for to remove duplicates 
    arrTabs.forEach(function (strTab) {
        if (strTab in objMistriaData) {
            objMistriaData[strTab] = new Set(objMistriaData[strTab]);
        } else {
            objMistriaData[strTab] = new Set(objMistriaDataDefault[strTab]);
        }
    });
    objMistriaData.options = ('options' in objMistriaData ? new Set(objMistriaData.options) : new Set(objMistriaDataDefault.options));
    objMistriaData.favorites = ('favorites' in objMistriaData ? new Set(objMistriaData.favorites) : new Set());

    const legacyWeather = localStorage.getItem('mistria_weather');
    if (legacyWeather === 'rain' || legacyWeather === 'snow') {
        objMistriaData.options.add(legacyWeather === 'rain' ? 'mode_rain' : 'mode_snow');
        localStorage.removeItem('mistria_weather');
    }
    if (objMistriaData.options.has('mode_rain')) {
        objMistriaData.options.delete('mode_snow');
        objMistriaData.options.delete('mode_stars');
    } else if (objMistriaData.options.has('mode_snow')) {
        objMistriaData.options.delete('mode_stars');
    }

    // for backward compatibility with old data structure
    if (objMistriaData.tab === 'gift') {
        objMistriaData.tab = 'gifts';
    }

    applyWeatherSpeed(objMistriaData.weatherSpeed);
    applyWeatherCount(objMistriaData.weatherCount);

    if ($('.spent_time_total').length && !bolWakatimeInfoReady) {
        bolWakatimeInfoReady = true;
        $('.spent_time_total span').html(`${minutesToTime((objBuild.spent_time_total + 120 * 60), true)}`);

        const strBirthdayIcon = `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="48" height="44" viewBox="0 0 48 44">
                    <path d="M0 0 C7.92 0 15.84 0 24 0 C24 1.32 24 2.64 24 4 C25.32 4 26.64 4 28 4 C28 6.64 28 9.28 28 12 C29.32 12 30.64 12 32 12 C32 18.6 32 25.2 32 32 C30.68 32 29.36 32 28 32 C28 33.32 28 34.64 28 36 C17.44 36 6.88 36 -4 36 C-4 34.68 -4 33.36 -4 32 C-5.32 32 -6.64 32 -8 32 C-8 25.4 -8 18.8 -8 12 C-6.68 12 -5.36 12 -4 12 C-4 9.36 -4 6.72 -4 4 C-2.68 4 -1.36 4 0 4 C0 2.68 0 1.36 0 0 Z " fill="#62A1BD" transform="translate(12,4)"/>
                    <path d="M0 0 C7.92 0 15.84 0 24 0 C24 1.32 24 2.64 24 4 C25.32 4 26.64 4 28 4 C28 9.28 28 14.56 28 20 C17.44 20 6.88 20 -4 20 C-4 14.72 -4 9.44 -4 4 C-2.68 4 -1.36 4 0 4 C0 2.68 0 1.36 0 0 Z " fill="#FA87BC" transform="translate(12,4)"/>
                    <path d="M0 0 C1.32 0 2.64 0 4 0 C4 2.64 4 5.28 4 8 C14.56 8 25.12 8 36 8 C36 5.36 36 2.72 36 0 C37.32 0 38.64 0 40 0 C40 6.6 40 13.2 40 20 C38.68 20 37.36 20 36 20 C36 17.36 36 14.72 36 12 C25.44 12 14.88 12 4 12 C4 14.64 4 17.28 4 20 C2.68 20 1.36 20 0 20 C0 13.4 0 6.8 0 0 Z " fill="#A53A60" transform="translate(4,16)"/>
                    <path d="M0 0 C7.92 0 15.84 0 24 0 C24 1.32 24 2.64 24 4 C25.32 4 26.64 4 28 4 C28 6.64 28 9.28 28 12 C26.68 12 25.36 12 24 12 C24 10.68 24 9.36 24 8 C16.08 8 8.16 8 0 8 C0 9.32 0 10.64 0 12 C-1.32 12 -2.64 12 -4 12 C-4 9.36 -4 6.72 -4 4 C-2.68 4 -1.36 4 0 4 C0 2.68 0 1.36 0 0 Z " fill="#E0AA47" transform="translate(12,4)"/>
                    <path d="M0 0 C10.56 0 21.12 0 32 0 C32 1.32 32 2.64 32 4 C21.44 4 10.88 4 0 4 C0 2.68 0 1.36 0 0 Z " fill="#010100" transform="translate(8,36)"/>
                    <path d="M0 0 C10.56 0 21.12 0 32 0 C32 1.32 32 2.64 32 4 C21.44 4 10.88 4 0 4 C0 2.68 0 1.36 0 0 Z " fill="#FEDCC4" transform="translate(8,28)"/>
                    <path d="M0 0 C7.92 0 15.84 0 24 0 C24 1.32 24 2.64 24 4 C16.08 4 8.16 4 0 4 C0 2.68 0 1.36 0 0 Z " fill="#7CBDDB" transform="translate(12,12)"/>
                    <path d="M0 0 C7.92 0 15.84 0 24 0 C24 1.32 24 2.64 24 4 C16.08 4 8.16 4 0 4 C0 2.68 0 1.36 0 0 Z " fill="#000100" transform="translate(12,4)"/>
                    <path d="M0 0 C1.32 0 2.64 0 4 0 C4 6.6 4 13.2 4 20 C2.68 20 1.36 20 0 20 C0 13.4 0 6.8 0 0 Z " fill="#010101" transform="translate(40,16)"/>
                    <path d="M0 0 C1.32 0 2.64 0 4 0 C4 6.6 4 13.2 4 20 C2.68 20 1.36 20 0 20 C0 13.4 0 6.8 0 0 Z " fill="#010101" transform="translate(4,16)"/>
                    <path d="M0 0 C1.32 0 2.64 0 4 0 C4 2.64 4 5.28 4 8 C2.68 8 1.36 8 0 8 C0 5.36 0 2.72 0 0 Z " fill="#010101" transform="translate(36,8)"/>
                    <path d="M0 0 C1.32 0 2.64 0 4 0 C4 2.64 4 5.28 4 8 C2.68 8 1.36 8 0 8 C0 5.36 0 2.72 0 0 Z " fill="#010101" transform="translate(8,8)"/>
                </svg>`;

        tippy('.wakatime_icon', {
            content: `
            <p class="save_file">
                I began tracking time in March 2026, and since then <span style="white-space: nowrap;">${minutesToTime((objBuild.spent_time_total))}</span> has been recorded. 
                Before that, I had already spent ~120 hours on the project.
            </p>
            <p class="save_file with_icon">
                ${strBirthdayIcon} Tracker - December 28, 2024
            </p>
            <p class="save_file with_icon">
                ${strBirthdayIcon} Layout Planner - February 20, 2026 (May 17, 2026 - v1)
            </p>`,
            allowHTML: true,
        });
    }
}

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const el = document.createElement('script');
        el.src = src;
        el.onload = resolve;
        el.onerror = () => reject(new Error(`Could not load ${src}`));
        document.head.appendChild(el);
    });
}

function loadChartJs() {
    if (typeof Chart !== 'undefined') return Promise.resolve();
    promiseChartJs ??= loadScript(SCRIPT_DIR + 'chart.js')
        .then(() => loadScript(SCRIPT_DIR + 'chartjs-plugin-colorschemes.min.js'))
        .catch((err) => {
            promiseChartJs = null;
            throw err;
        });
    return promiseChartJs;
}

function showWakatimeChart(strKey) {
    loadChartJs().then(() => {
        const strCanvasID = `spent_time_chart_${strKey}`;
        const chart = Chart.getChart(strCanvasID)
            || new Chart(document.getElementById(strCanvasID).getContext('2d'), createChartConfig(objBuild.spent_time));

        setTimeout(function () {
            chart.config.options.animation = true;
            chart.update();
        }, 1000);
    }).catch((err) => console.log(err));
}

function openDonatePopup() {
    $('#popup_donate').show();
    showWakatimeChart('donate');
}

function openChangelogPopup() {
    $('#popup_changelog').show();
    showWakatimeChart('changelog');
}

function getAtmosphereMode() {
    if (objMistriaData.options.has('mode_rain')) return 'mode_rain';
    if (objMistriaData.options.has('mode_snow')) return 'mode_snow';
    if (objMistriaData.options.has('mode_stars')) return 'mode_stars';
    return 'none';
}

function syncAtmosphereDropdown() {
    const value = getAtmosphereMode();
    $('.dropdown-item.atmosphere').removeClass('selected');
    $(`.dropdown-item.atmosphere[data-value="${value}"]`).addClass('selected');
    $('#atmosphere_menu').toggleClass('stars', value === 'mode_stars').toggleClass('none', value === 'none');
    syncWeatherParticles();
}

function changeAtmosphere(objElem) {
    if ($(objElem).hasClass('selected')) return;

    const value = $(objElem).attr('data-value');
    ['mode_stars', 'mode_rain', 'mode_snow'].forEach((mode) => {
        objMistriaData.options.delete(mode);
        $('#page').removeClass(mode);
    });

    if (value && value !== 'none') {
        objMistriaData.options.add(value);
        $('#page').addClass(value);
    }

    saveData();
    syncAtmosphereDropdown();
}

function saveData() {
    // convert to array since JSON.stringify does not work on sets
    arrTabs.forEach(function (strTab) {
        if (strTab in objMistriaData) {
            objMistriaData[strTab] = [...objMistriaData[strTab]];
        }
    });
    objMistriaData.options = [...objMistriaData.options];
    objMistriaData.favorites = [...objMistriaData.favorites];

    localStorage.setItem('mistria_data', JSON.stringify(objMistriaData));
    loadData();
}

function capitalizeFirstLetter(val) {
    return String(val).charAt(0).toUpperCase() + String(val).slice(1).toLowerCase();
}

function loadChangelog() {

    $('.changelog_tab').on('click', function () {
        loadChangelogTab($(this).attr('data-tab'));
    });

    Object.keys(objChangelog).forEach(function (strTab) {
        let $divWrapper = $(`#changelog_tab_${strTab} .plan_section_list`);

        objChangelog[strTab].forEach(function (objPlan) {
            let $divPlanItem = $('<li>', { 'class': 'plan_section' });

            $divPlanItem.append(`<div class="plan_section_date">${objPlan.date}<div class="icons"></div></div>`);

            if (objPlan.date == "Future") {
                $divPlanItem.addClass('bold');
            }

            if ('tags' in objPlan) {
                objPlan.tags.forEach(function (strTag) {
                    switch (strTag) {
                        case "feedback":
                            $divPlanItem.find('.plan_section_date .icons').append(`
                                <div class="icon changelog_${strTag}">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-linecap="round" stroke-linejoin="round" id="Message-Circle-Heart--Streamline-Lucide" height="24" width="24">
                                        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" stroke-width="2"></path>
                                        <path d="M15.8 9.2a2.5 2.5 0 0 0 -3.5 0l-0.3 0.4 -0.35 -0.3a2.42 2.42 0 1 0 -3.2 3.6l3.6 3.5 3.6 -3.5c1.2 -1.2 1.1 -2.7 0.2 -3.7" stroke-width="2"></path>
                                    </svg>
                                </div>`);
                            break;
                        case "star":
                            $divPlanItem.addClass('bold');
                            $divPlanItem.find('.plan_section_date .icons').append(`
                                <div class="icon changelog_${strTag}">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
                                        fill="none"  stroke="#000000" stroke-width="2" stroke-linecap="round"
                                        stroke-linejoin="round" class="feather feather-star">
                                        <polygon
                                            points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2">
                                        </polygon>
                                    </svg>
                                </div>`);
                            break;
                    }
                });
            }

            $divPlanItem.append(`<ul class="plan_section_items"></ul>`);

            objPlan.info.forEach(function (strPlan) {
                strPlan = strPlan.replaceAll('{{feedback}}', `
                    <div class="icon changelog_feedback">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-linecap="round" stroke-linejoin="round" id="Message-Circle-Heart--Streamline-Lucide" height="24" width="24">
                            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" stroke-width="2"></path>
                            <path d="M15.8 9.2a2.5 2.5 0 0 0 -3.5 0l-0.3 0.4 -0.35 -0.3a2.42 2.42 0 1 0 -3.2 3.6l3.6 3.5 3.6 -3.5c1.2 -1.2 1.1 -2.7 0.2 -3.7" stroke-width="2"></path>
                        </svg>
                    </div>`);
                $divPlanItem.find('.plan_section_items').append(`<li class="plan_section_item">${strPlan}</li>`);
            });

            $divWrapper.append($divPlanItem);
        });
    });
}

function loadChangelogTab(strTabKey) {
    if ($('#changelog_content').hasClass(strTabKey)) {
        return;
    }

    $('#changelog_content').removeClass(['tracker', 'planner', 'misc'].join(' '));
    $('#changelog_content').addClass(strTabKey);
}

function randRange(min, max) {
    return min + Math.random() * (max - min);
}

const WEATHER_RAIN_BASE = 90;
const WEATHER_SNOW_BASE = 90;
let weatherRainCount = WEATHER_RAIN_BASE;
let weatherSnowCount = WEATHER_SNOW_BASE;

function clampWeatherFactor(value) {
    const factor = Math.round(Number(value) * 10) / 10;
    if (!Number.isFinite(factor)) return 1;
    return Math.min(2, Math.max(0.5, factor));
}

function applyWeatherSpeed(speed) {
    const value = clampWeatherFactor(speed);
    document.documentElement.style.setProperty('--weather-speed', String(value));
    const input = document.getElementById('weather_speed');
    if (input && document.activeElement !== input) input.value = value.toFixed(1);
    const label = document.querySelector('.weather_speed_value');
    if (label) label.textContent = `${value.toFixed(1)}x`;
    $('.weather_slider_reset[data-target="weather_speed"]').prop('disabled', value === 1);
    return value;
}

function applyWeatherCount(count) {
    const value = clampWeatherFactor(count);
    weatherRainCount = Math.round(WEATHER_RAIN_BASE * value);
    weatherSnowCount = Math.round(WEATHER_SNOW_BASE * value);
    const input = document.getElementById('weather_count');
    if (input && document.activeElement !== input) input.value = value.toFixed(1);
    $('.weather_slider_reset[data-target="weather_count"]').prop('disabled', value === 1);
    syncWeatherParticles();
    return value;
}

function resetWeatherSlider(objButton) {
    const input = document.getElementById(objButton.dataset.target);
    if (!input) return;
    input.value = '1';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
}

let bolWeatherSpeedDrag = false;
document.addEventListener('pointerdown', (e) => {
    bolWeatherSpeedDrag = !!e.target.closest?.('.weather_slider');
}, true);
document.addEventListener('click', (e) => {
    if (bolWeatherSpeedDrag && !e.target.closest?.('.weather_slider')) {
        e.stopPropagation();
    }
}, true);
$(function () {
    $('.weather_slider').on('click', (e) => e.stopPropagation());
});
document.addEventListener('pointerup', () => {
    setTimeout(() => { bolWeatherSpeedDrag = false; }, 0);
}, true);

const WEATHER_TYPES = {
    mode_rain: { cls: 'rain', frames: [0, -9, -18], speed: () => 3 + Math.floor(Math.random() * 4) },
    mode_snow: { cls: 'snow', frames: [0, -8], speed: () => randRange(0.1, 0.3) },
};
const WEATHER_VH_PER_SECOND = 60 / 270 * 100;

function createWeatherParticle(type) {
    const el = document.createElement('span');
    const angle = randRange(300, 320) * Math.PI / 180;
    const speed = type.speed() * WEATHER_VH_PER_SECOND;
    el.className = `weather_particle ${type.cls}`;
    el.style.setProperty('--weather-vx', (speed * Math.cos(angle)).toFixed(3));
    el.style.setProperty('--weather-vy', (-speed * Math.sin(angle)).toFixed(3));
    el.style.setProperty('--weather-px', Math.random().toFixed(4));
    el.style.setProperty('--weather-py', Math.random().toFixed(4));
    el.style.backgroundPosition = `${type.frames[Math.floor(Math.random() * type.frames.length)]}px 0`;
    return el;
}

function syncWeatherAspect() {
    document.getElementById('weather_overlay')?.style.setProperty('--weather-aspect', (window.innerWidth / window.innerHeight).toFixed(3));
}
window.addEventListener('resize', syncWeatherAspect);

function syncWeatherParticles() {
    const overlay = document.getElementById('weather_overlay');
    const host = overlay?.querySelector('.weather_particles');
    if (!host || !objMistriaData) return;

    const mode = getAtmosphereMode();
    const type = WEATHER_TYPES[mode];
    const count = mode === 'mode_snow' ? weatherSnowCount : weatherRainCount;

    overlay.classList.toggle('rain', mode === 'mode_rain');
    overlay.classList.toggle('snow', mode === 'mode_snow');
    const label = document.querySelector('.weather_count_value');
    if (label) label.textContent = String(count);

    if (!type) {
        host.replaceChildren();
        return;
    }
    if (host.firstElementChild && !host.firstElementChild.classList.contains(type.cls)) {
        host.replaceChildren();
    }

    const current = host.childElementCount;
    if (current > count) {
        for (let i = current; i > count; i--) host.lastElementChild.remove();
    } else if (current < count) {
        const frag = document.createDocumentFragment();
        for (let i = current; i < count; i++) frag.appendChild(createWeatherParticle(type));
        syncWeatherAspect();
        host.appendChild(frag);
    }
}

$(function () {
    loadData();
    loadChangelog();

    $(document).on('input', '#weather_speed', function () {
        applyWeatherSpeed(this.value);
    });
    $(document).on('input', '#weather_count', function () {
        applyWeatherCount(this.value);
    });
    $(document).on('change', '#weather_speed', function () {
        objMistriaData.weatherSpeed = applyWeatherSpeed(this.value);
        saveData();
    });
    $(document).on('change', '#weather_count', function () {
        objMistriaData.weatherCount = applyWeatherCount(this.value);
        saveData();
    });

    tippy('#weather_help', {
        content: 'Just an ambience element. Can cause lagginess on slower devices',
    });

    tippy('#triangle img', {
        content: 'Red bull, please?',
    });

    tippy('.changelog_star', {
        content: 'Milestone',
    });

    tippy('.changelog_feedback', {
        content: 'Based on feedback',
    });

    //remove trailing slash
    if (window.location.pathname.length > 1 && window.location.pathname.endsWith('/')) {
        const newPath = window.location.pathname.replace(/\/+$/, '');
        window.history.replaceState({}, '', newPath + window.location.search + window.location.hash);
    }
});