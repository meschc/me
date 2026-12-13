// weather.js — погода в Москве рядом с часами (open-meteo, без ключа). Не загрузилась — просто не показываем.
import { $$ } from '../core/env.js';
import { icon } from '../icons.js';
import { t as tr } from '../i18n.js';

const URL = 'https://api.open-meteo.com/v1/forecast?latitude=55.7558&longitude=37.6173&current=temperature_2m,weather_code,is_day&timezone=Europe%2FMoscow';

// коды WMO → иконка Lucide и подпись
const kind = (code, day) => {
  if (code === 0) return [day ? 'sun' : 'moon', 'clear'];
  if (code <= 2) return [day ? 'cloud-sun' : 'cloud-moon', 'partly'];
  if (code === 3) return ['cloud', 'overcast'];
  if (code <= 48) return ['cloud-fog', 'fog'];
  if (code <= 57) return ['cloud-drizzle', 'drizzle'];
  if (code <= 67 || (code >= 80 && code <= 82)) return ['cloud-rain', 'rain'];
  if (code <= 77 || code === 85 || code === 86) return ['cloud-snow', 'snow'];
  return ['cloud-lightning', 'storm'];
};

export async function initWeather() {
  const els = $$('.weather');
  if (!els.length) return;
  try {
    const r = await fetch(URL);
    const { current: c } = await r.json();
    const [ic, label] = kind(c.weather_code, c.is_day);
    const t = Math.round(c.temperature_2m);
    els.forEach((el) => {
      el.innerHTML = `${icon(ic)}${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}°`;
      el.title = tr('weather.inMoscow', { w: tr(`weather.${label}`) });
      el.classList.add('on');
    });
    const sky = ic === 'cloud-snow' ? 'snow' : (ic === 'cloud-rain' || ic === 'cloud-drizzle' || ic === 'cloud-lightning') ? 'rain' : /cloud|fog/.test(ic) ? 'cloud' : 'none';
    dispatchEvent(new CustomEvent('weather', { detail: { kind: sky } }));
  } catch { /* без погоды тоже нормально */ }
}
