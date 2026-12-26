'use strict';

const IMG = {
  sanya: '__IMG_SANYA__'
};

const PLANE_NAME = 'Пиволёт';

const CFG = {
  BASE_H: 720,          // опорная логическая высота для физики
  W: 360,               // логическая ширина портретной сцены
  GROUND_FRAC: 0.105,   // высота земли от HD
  PLANE_R: 16,          // радиус хитбокса кукурузника
  PLANE_X: 0.26,        // позиция самолёта по ширине в игре
  GRAV: 1500,           // гравитация при BASE_H, ед/с²
  LIFT_HOLD: -2700,     // тяга при удержании, ед/с²
  FLAP_KICK: -235,      // импульс при нажатии
  VY_MIN: -450,
  VY_MAX: 640,
  BASE_SPEED: 228,      // скорость мира в начале, ед/с (логическая ширина 360)
  MAX_SPEED: 322,
  SPEED_STEP: 2.0,      // прибавка скорости за пройденную колонну
  ATTRACT_SPEED: 120,
  COL_W: 70,            // ширина колонны
  GAP_START_FRAC: 0.30, // стартовый просвет от HD
  GAP_MIN_FRAC: 0.225,  // минимальный просвет от HD
  GAP_SHRINK: 0.0012,   // уменьшение доли просвета за колонну
  GAP_JITTER_MIN: 0.90, // разброс размера просвета
  GAP_JITTER_MAX: 1.08,
  MARGIN_TOP_FRAC: 0.055,
  MARGIN_BOTTOM_FRAC: 0.085,
  SPACING_MIN: 1.42,    // минимальный интервал между колоннами, с
  SPACING_MAX: 1.97,    // максимальный интервал между колоннами, с
  FIRST_COL_DELAY: 1.4,
  MILESTONE: 10
};

const ITEMS = {
  beer:  { id: 'beer',  name: 'Пиво',   pts: 10, color: '#ffd23f' },
  nuts:  { id: 'nuts',  name: 'Орешки', pts: 5,  color: '#e0a45f' },
  chips: { id: 'chips', name: 'Чипсы',  pts: 7,  color: '#ffb238' }
};
const ITEM_ORDER = ['beer', 'nuts', 'chips'];

const MEDALS = [
  { id: 'platinum', min: 180, name: 'Платина' },
  { id: 'gold',     min: 110, name: 'Золото' },
  { id: 'silver',   min: 60,  name: 'Серебро' },
  { id: 'bronze',   min: 25,  name: 'Бронза' }
];

const OVER_TITLES = [
  { min: 0,   text: PLANE_NAME + ' приземлился' },
  { min: 25,  text: 'Уже неплохой полёт!' },
  { min: 60,  text: 'Пилот с характером!' },
  { min: 110, text: 'Гроза колонн!' },
  { min: 180, text: 'Легенда неба!' }
];

const SAVE_KEY = 'kukuruznik-v1';
