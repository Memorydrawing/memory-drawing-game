import {OLD_MASTER_REFERENCES} from './old_master_catalog.js';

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
  return choice ? OLD_MASTER_REFERENCES.filter(ref => !choice[1] || ref.kind === choice[1]) : null;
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
export function loadMasterImage(ref) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Reference image could not be loaded. Return to setup and try again.'));
    image.src = masterImageURL(ref);
  });
}
export function containImage(image, size) {
  const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
  const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
  return [(size - width) / 2, (size - height) / 2, width, height];
}
