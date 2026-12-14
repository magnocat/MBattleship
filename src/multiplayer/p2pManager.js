import Peer from 'peerjs';
import { computeSha256 } from '../storage/hwid.js';
import { hasUnsafeKey, isValidCoord } from '../security/sanitizer.js';

/**
 * Gerencia partidas 1 vs 1 via WebRTC (PeerJS) com protocolo Commit-Reveal SHA-256.
 */
export class P2PManager {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.peer = null;
    this.conn = null;
    this.peerId = '';
    this.localSalt = '';
    this.localCommitHash = '';
    this.remoteCommitHash = '';
  }

  /**
   * Gera compromisso SHA-256 do posicionamento da frota local.
   * @param {object[]} ships
   */
  async createFleetCommit(ships) {
    this.localSalt = `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
    const canonical = JSON.stringify(ships.map((s) => ({ id: s.id, cells: s.cells })));
    this.localCommitHash = await computeSha256(`${canonical}|${this.localSalt}`);
    return { commitHash: this.localCommitHash, salt: this.localSalt };
  }

  /**
   * Valida o posicionamento revelado pelo oponente contra o hash recebido no início.
   * @param {object[]} revealedShips
   * @param {string} remoteSalt
   * @param {string} expectedCommitHash
   */
  async verifyRemoteCommit(revealedShips, remoteSalt, expectedCommitHash) {
    if (!Array.isArray(revealedShips) || typeof remoteSalt !== 'string') return false;
    const canonical = JSON.stringify(revealedShips.map((s) => ({ id: s.id, cells: s.cells })));
    const actualHash = await computeSha256(`${canonical}|${remoteSalt}`);
    return actualHash === expectedCommitHash;
  }

  init(remotePeerId = '') {
    this.destroy();
    const stunUrl = import.meta?.env?.VITE_STUN_SERVER || 'stun:stun.l.google.com:19302';
    this.peer = new Peer({
      config: { iceServers: [{ urls: stunUrl }] },
    });

    this.peer.on('open', (id) => {
      this.peerId = id;
      this.handlers.onReady?.(id);
      if (remotePeerId) {
        const conn = this.peer.connect(remotePeerId);
        this._attachConnection(conn);
      }
    });

    this.peer.on('connection', (conn) => {
      this._attachConnection(conn);
    });

    this.peer.on('error', (err) => {
      this.handlers.onError?.(err?.message || 'Erro de conexão P2P');
    });
  }

  _attachConnection(conn) {
    this.conn = conn;
    conn.on('open', () => {
      this.handlers.onConnected?.(conn.peer);
    });
    conn.on('data', (payload) => {
      if (!payload || typeof payload !== 'object' || hasUnsafeKey(payload)) return;
      if (payload.type === 'commit' && typeof payload.hash === 'string') {
        this.remoteCommitHash = payload.hash;
        this.handlers.onCommit?.(payload.hash);
      } else if (payload.type === 'fire' && isValidCoord(payload.coord)) {
        this.handlers.onRemoteFire?.(payload.coord, payload.shipId || null);
      } else if (payload.type === 'fire_result') {
        this.handlers.onRemoteFireResult?.(payload);
      } else if (payload.type === 'reveal') {
        this.handlers.onReveal?.(payload);
      }
    });
    conn.on('close', () => {
      this.handlers.onDisconnected?.();
    });
  }

  send(payload) {
    if (this.conn && this.conn.open) {
      this.conn.send(payload);
    }
  }

  destroy() {
    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
