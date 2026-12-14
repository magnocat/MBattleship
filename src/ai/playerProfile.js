import { loadProfileTxt, saveProfileTxt } from '../storage/txtStorage.js';

export function createDefaultProfile(hwidHash) {
  return {
    hwidHash,
    elo: 1000,
    matches: 0,
    wins: 0,
    losses: 0,
    aiLevel: 1, // 1 = Iniciante, 2 = Tático (Paridade), 3 = Almirante (Mapa de Calor)
  };
}

export function getPlayerProfile(hwidHash) {
  const loaded = loadProfileTxt(hwidHash);
  if (loaded && typeof loaded.elo === 'number') {
    return loaded;
  }
  const profile = createDefaultProfile(hwidHash);
  saveProfileTxt(hwidHash, profile);
  return profile;
}

export function recordMatchResult(hwidHash, playerWon) {
  const profile = getPlayerProfile(hwidHash);
  profile.matches += 1;
  if (playerWon) {
    profile.wins += 1;
    profile.elo += 25;
  } else {
    profile.losses += 1;
    profile.elo = Math.max(800, profile.elo - 15);
  }

  if (profile.elo >= 1100 || profile.wins >= 4) {
    profile.aiLevel = 3;
  } else if (profile.elo >= 1025 || profile.wins >= 1) {
    profile.aiLevel = 2;
  } else {
    profile.aiLevel = 1;
  }

  saveProfileTxt(hwidHash, profile);
  return profile;
}
