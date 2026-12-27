import {OLD_MASTER_REFERENCES} from './old_master_catalog.js';
import {REALIST_PORTRAITS} from './realist_portraits.js';
import {REALIST_FEATURE_REFERENCES} from './realist_feature_catalog.js';
import {cropReferenceStudy} from './reference_image.js';

export const MASTER_FEATURES = [...OLD_MASTER_REFERENCES,...REALIST_PORTRAITS.filter(ref=>ref.kind==='head'),...REALIST_FEATURE_REFERENCES];

export const MASTER_OPTIONS = {
  'old-master-all': ['All features', null],
  'old-master-eye': ['Single eye', 'eye'],
  'old-master-eyes': ['Pair of eyes', 'eyes'],
  'old-master-nose': ['Nose', 'nose'],
  'old-master-mouth': ['Mouth', 'mouth'],
  'old-master-ear': ['Ear', 'ear'],
  'old-master-head': ['Head', 'head']
};

export function masterCollection(key) {
  const choice = MASTER_OPTIONS[key];
  return choice ? MASTER_FEATURES.filter(ref => !choice[1] || ref.kind === choice[1]) : null;
}

// Shuffle without replacement; only start a new deck after using every crop.
export function createMasterDeck(plates, random = Math.random) {
  if (!plates.length) throw new Error('No Old Master references available.');
  let queue = [], previous;
  return () => {
    if (!queue.length) {
      queue = [...plates];
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      if (queue.length > 1 && queue[queue.length - 1] === previous) {
        [queue[0], queue[queue.length - 1]] = [queue[queue.length - 1], queue[0]];
      }
    }
    return previous = queue.pop();
  };
}
export function masterImageURL(ref) {
  return ref.revision ? ref.path + '?v=' + encodeURIComponent(ref.revision) : ref.path;
}
export async function loadMasterImage(ref) {
  const src=ref.clientCrop?await cropReferenceStudy(ref):(ref.studyPath||masterImageURL(ref));
  return new Promise((resolve, reject) => {
    const image = new Image();
    if(/^https?:\/\//i.test(src))image.crossOrigin='anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Reference image could not be loaded. Return to setup and try again.'));
    image.src = src;
  });
}
export function containImage(image, size) {
  const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
  const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
  return [(size - width) / 2, (size - height) / 2, width, height];
}
