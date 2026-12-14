import { loadProfileTxt, saveProfileTxt } from '../storage/txtStorage.js';
import { sanitizeText } from '../security/sanitizer.js';

export function createDefaultProfile(hwidHash) {
  return {
    hwidHash,
    captainName: 'Comandante',
    ttsEnabled: false,
    elo: 1000,
    matches: 0,
    wins: 0,
    losses: 0,
    aiLevel: 1,
  };
}

export function getPlayerProfile(hwidHash) {
  const loaded = loadProfileTxt(hwidHash);
  if (loaded && typeof loaded.elo === 'number') {
    return {
      ...createDefaultProfile(hwidHash),
      ...loaded,
    };
  }
  const profile = createDefaultProfile(hwidHash);
  saveProfileTxt(hwidHash, profile);
  return profile;
}

export function updatePlayerSettings(hwidHash, patch = {}) {
  const profile = getPlayerProfile(hwidHash);
  if (typeof patch.captainName === 'string') {
    profile.captainName = sanitizeText(patch.captainName, 24) || 'Comandante';
  }
  if (typeof patch.ttsEnabled === 'boolean') {
    profile.ttsEnabled = patch.ttsEnabled;
  }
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
