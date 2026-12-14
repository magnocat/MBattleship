/**
 * Serviço de ciclo solar local (data/hora do jogador) e previsão do tempo gratuita (Open-Meteo).
 */

/**
 * Calcula posição do sol e paleta de iluminação conforme a hora local.
 * @param {Date} date
 */
export function getLocalSolarState(date = new Date()) {
  const hours = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  // Ângulo solar: 6h = nascer (0 rad), 12h = zênite (PI/2), 18h = pôr (PI)
  const sunAngle = ((hours - 6) / 12) * Math.PI;
  const elevation = Math.sin(sunAngle); // -1..1
  const sunX = -Math.cos(sunAngle) * 45;
  const sunY = Math.max(-15, elevation * 38);
  const sunZ = -24;

  let period = 'Noite';
  let skyColor = 0x06101f;
  let fogColor = 0x0b1a2e;
  let sunColor = 0x93c5fd;
  let sunIntensity = 0.55;
  let ambientIntensity = 0.45;
  let waterColor = 0x05243b;

  if (hours >= 5.5 && hours < 7.5) {
    period = 'Amanhecer';
    skyColor = 0xfdba74;
    fogColor = 0xfed7aa;
    sunColor = 0xfb923c;
    sunIntensity = 1.2;
    ambientIntensity = 0.75;
    waterColor = 0x0c4a6e;
  } else if (hours >= 7.5 && hours < 16.5) {
    period = 'Dia';
    skyColor = 0x4fb3e8;
    fogColor = 0x87ceeb;
    sunColor = 0xfff7ed;
    sunIntensity = 1.65;
    ambientIntensity = 0.95;
    waterColor = 0x076591;
  } else if (hours >= 16.5 && hours < 19.0) {
    period = 'Entardecer';
    skyColor = 0xea580c;
    fogColor = 0xfb923c;
    sunColor = 0xfdba74;
    sunIntensity = 1.25;
    ambientIntensity = 0.7;
    waterColor = 0x0b3b59;
  }

  return {
    hours,
    period,
    isNight: elevation <= 0,
    sunPosition: { x: sunX, y: sunY, z: sunZ },
    skyColor,
    fogColor,
    sunColor,
    sunIntensity,
    ambientIntensity,
    waterColor,
  };
}

/**
 * Mapeia código WMO da Open-Meteo para efeito climático no jogo.
 * @param {number} code
 */
export function mapWmoWeather(code) {
  if (code >= 95) return { condition: 'storm', label: 'Tempestade com Raios' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { condition: 'snow', label: 'Neve' };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'rain', label: 'Chuva' };
  }
  if (code >= 45 && code <= 48) return { condition: 'fog', label: 'Nevoeiro' };
  if (code >= 1 && code <= 3) return { condition: 'cloudy', label: 'Nublado' };
  return { condition: 'clear', label: 'Céu Limpo' };
}

function getBrowserCoords() {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ lat: -23.5505, lon: -46.6333 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => resolve({ lat: -23.5505, lon: -46.6333 }),
      { timeout: 3500, maximumAge: 600_000 }
    );
  });
}

/**
 * Consulta a previsão do tempo atual via Open-Meteo (sem chave de API).
 */
export async function fetchLocalWeather() {
  try {
    const { lat, lon } = await getBrowserCoords();
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
      '&current=temperature_2m,precipitation,snowfall,weather_code,wind_speed_10m';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Falha Open-Meteo');
    const data = await res.json();
    const cur = data?.current || {};
    const mapped = mapWmoWeather(Number(cur.weather_code ?? 0));
    return {
      ok: true,
      condition: mapped.condition,
      label: mapped.label,
      temperature: Number(cur.temperature_2m ?? 22),
      windSpeed: Number(cur.wind_speed_10m ?? 10),
    };
  } catch {
    return {
      ok: false,
      condition: 'clear',
      label: 'Céu Limpo (Offline)',
      temperature: 22,
      windSpeed: 10,
    };
  }
}
