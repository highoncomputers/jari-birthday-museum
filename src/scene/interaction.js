const entries = new Map();

export function registerInteractable(id, entry) {
  entries.set(id, entry);
}

export function unregisterInteractable(id) {
  entries.delete(id);
}

export function getInteractables() {
  return [...entries.values()];
}

export function clearInteractables() {
  entries.clear();
}
