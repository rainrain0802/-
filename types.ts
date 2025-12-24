
export enum AppState {
  MENU = 'MENU',
  LOADING = 'LOADING',
  EXPERIENCE = 'EXPERIENCE'
}

export enum TreeState {
  TREE = 'TREE',
  EXPLODE = 'EXPLODE',
  ZOOM = 'ZOOM'
}

export interface ParticleData {
  initialPosition: [number, number, number];
  treePosition: [number, number, number];
  explodePosition: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}
