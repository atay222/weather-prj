// ============================================================
//  API в этом файле находится в ДВУХ местах:
//   - API №1 в функции loadByCity   (город -> координаты)
//   - API №2 в функции loadByCoords (координаты -> погода)
//  Оба бесплатные, ключ не нужен. Ищи метки "=== API" ниже.
// ============================================================

// Находим элементы на странице
const input = document.querySelector("#cityInput");
const searchBtn = document.querySelector("#searchBtn");
const randomBtn = document.querySelector("#randomBtn");
const unitBtn = document.querySelector("#unitBtn");
const loader = document.querySelector("#loader");
const errorBox = document.querySelector("#error");
const result = document.querySelector("#result");

// Здесь храним последние данные и выбранные градусы
let place = null;
let weatherData = null;
let unit = "C";

// Все коды погоды Open-Meteo: код -> [текст, эмодзи, тип для совета]
const weatherCodes = {
  0: ["Ясно", "☀️", "sunny"],
  1: ["Преимущественно ясно", "🌤️", "sunny"],
  2: ["Переменная облачность", "⛅", "cloudy"],
  3: ["Пасмурно", "☁️", "cloudy"],
  45: ["Туман", "🌫️", "cloudy"],
  48: ["Изморозь", "🌫️", "cloudy"],
  51: ["Лёгкая морось", "🌦️", "rainy"],
  53: ["Морось", "🌦️", "rainy"],
  55: ["Сильная морось", "🌧️", "rainy"],
  56: ["Ледяная морось", "🌧️", "rainy"],
  57: ["Сильная ледяная морось", "🌧️", "rainy"],
  61: ["Лёгкий дождь", "🌦️", "rainy"],
  63: ["Дождь", "🌧️", "rainy"],
  65: ["Ливень", "🌧️", "rainy"],
  66: ["Ледяной дождь", "🌧️", "rainy"],
  67: ["Сильный ледяной дождь", "🌧️", "rainy"],
  71: ["Лёгкий снег", "🌨️", "snowy"],
  73: ["Снегопад", "❄️", "snowy"],
  75: ["Сильный снег", "❄️", "snowy"],
  77: ["Снежная крупа", "❄️", "snowy"],
  80: ["Ливневый дождь", "🌧️", "rainy"],
  81: ["Сильный ливневый дождь", "🌧️", "rainy"],
  82: ["Очень сильный ливень", "⛈️", "rainy"],
  85: ["Снежный ливень", "🌨️", "snowy"],
  86: ["Сильный снежный ливень", "🌨️", "snowy"],
  95: ["Гроза", "⛈️", "stormy"],
  96: ["Гроза с градом", "⛈️", "stormy"],
  99: ["Сильная гроза с градом", "⛈️", "stormy"],
};

// Советы по типу погоды
const tips = {
  sunny: "Отличный день для прогулки! Не забудь очки 😎",
  cloudy: "Без зонта можно, но кофта не помешает 🧥",
  rainy: "Бери зонт! ☂️",
  snowy: "Одевайся теплее и надень шапку 🧣",
  stormy: "Лучше остаться дома 🏠",
};

// Города для кнопки «Случайный»
const randomCities = [
  "Бишкек", "Ош", "Москва", "Токио", "Рим", "Дубай", "Нью-Йорк",
  "Рейкьявик", "Сидней", "Каир", "Париж", "Алматы", "Ташкент", "Сеул",
];

// Если кода нет в списке, всё равно показываем нормальный текст
function getWeather(code) {
  return weatherCodes[code] || ["Переменная погода", "🌡️", "cloudy"];
}

// Переводим градусы, если выбраны °F
function deg(celsius) {
  const value = unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
  return Math.round(value) + "°";
}

// Из "2026-12-20T07:45" берём только время "07:45"
function timeOnly(text) {
  return text ? text.slice(11, 16) : "—";
}

// ------------------------------------------------------------
// ШАГ 1. Ищем город по названию
// ------------------------------------------------------------
async function loadByCity(city) {
  try {
    loader.classList.remove("hidden");
    errorBox.classList.add("hidden");

    // === API №1: геокодинг (название города -> координаты) ===
    const url =
      "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(city) +
      "&count=1&language=ru&format=json";

    const response = await fetch(url);
    const data = await response.json();
    // =========================================================

    if (!data.results) {
      showError("Город не найден. Проверьте название.");
      loader.classList.add("hidden");
      return;
    }

    // Передаём найденный город (с координатами) дальше
    await loadByCoords(data.results[0]);
  } catch (error) {
    showError("Не удалось загрузить данные. Проверьте интернет.");
    loader.classList.add("hidden");
  }
}

// ------------------------------------------------------------
// ШАГ 2. Загружаем погоду по координатам
// ------------------------------------------------------------
async function loadByCoords(newPlace) {
  try {
    // === API №2: прогноз погоды (координаты -> погода) ===
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + newPlace.latitude +
      "&longitude=" + newPlace.longitude +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset" +
      "&wind_speed_unit=ms&timezone=auto";

    const response = await fetch(url);
    weatherData = await response.json();
    // =====================================================

    place = newPlace;
    showAll();
  } catch (error) {
    showError("Не удалось загрузить данные. Проверьте интернет.");
  } finally {
    loader.classList.add("hidden");
  }
}

// ------------------------------------------------------------
// Показ данных на странице (API здесь уже не вызывается)
// ------------------------------------------------------------
function showAll() {
  const current = weatherData.current;
  const daily = weatherData.daily;
  const weather = getWeather(current.weather_code);
  const type = weather[2];

  document.querySelector("#cityName").textContent =
    place.name + (place.country ? ", " + place.country : "");
  document.querySelector("#weatherEmoji").textContent = weather[1];
  document.querySelector("#temperature").textContent = deg(current.temperature_2m) + unit;
  document.querySelector("#weatherText").textContent = weather[0];
  document.querySelector("#feels").textContent = deg(current.apparent_temperature) + unit;
  document.querySelector("#wind").textContent = current.wind_speed_10m;
  document.querySelector("#humidity").textContent = current.relative_humidity_2m;
  document.querySelector("#sunrise").textContent = timeOnly(daily.sunrise[0]);
  document.querySelector("#sunset").textContent = timeOnly(daily.sunset[0]);
  document.querySelector("#todayMax").textContent = deg(daily.temperature_2m_max[0]) + unit;

  // Совет: сначала проверяем жару и мороз, потом тип погоды
  let tip = tips[type];
  if (current.temperature_2m >= 30) tip = "Жарко! Пей больше воды 💧";
  if (current.temperature_2m <= -10) tip = "Очень холодно, одевайся потеплее! 🥶";
  document.querySelector("#tip").textContent = tip;

  showForecast(daily);
  result.classList.remove("hidden");
}

// Прогноз на 5 дней
function showForecast(daily) {
  const forecast = document.querySelector("#forecast");
  forecast.innerHTML = "";

  for (let i = 0; i < 5; i++) {
    const weather = getWeather(daily.weather_code[i]);
    const date = new Date(daily.time[i] + "T12:00");
    let dayName = date.toLocaleDateString("ru-RU", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    if (i === 0) dayName = "Сегодня";

    forecast.innerHTML += `
      <div class="day ${i === 0 ? "today" : ""}">
        <div><b>${dayName}</b></div>
        <div class="emoji">${weather[1]}</div>
        <small>${weather[0]}</small>
        <b>${deg(daily.temperature_2m_min[i])} / ${deg(daily.temperature_2m_max[i])}</b>
      </div>
    `;
  }
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

// ---------- Кнопки ----------

// Найти
searchBtn.addEventListener("click", function () {
  const city = input.value.trim();
  if (city === "") {
    showError("Введите название города");
    return;
  }
  loadByCity(city);
});

// Enter в поле ввода
input.addEventListener("keydown", function (event) {
  if (event.key === "Enter") searchBtn.click();
});

// Быстрые города
document.querySelectorAll(".city").forEach(function (btn) {
  btn.addEventListener("click", function () {
    input.value = btn.dataset.city;
    loadByCity(btn.dataset.city);
  });
});

// Случайный город
randomBtn.addEventListener("click", function () {
  const city = randomCities[Math.floor(Math.random() * randomCities.length)];
  input.value = city;
  loadByCity(city);
});

// Переключатель °C / °F
unitBtn.addEventListener("click", function () {
  unit = unit === "C" ? "F" : "C";
  unitBtn.textContent = "°" + unit;
  if (weatherData) showAll();
});

// При запуске показываем Бишкек
loadByCity("Бишкек");