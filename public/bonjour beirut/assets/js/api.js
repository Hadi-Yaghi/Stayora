
import { rooms } from "./mock-data.js";

// We are using demo data for now.
// Later, this file can connect to the Laravel backend.

export const DEMO_MODE = true;

export async function listRooms() {
  return rooms.map(room => ({ ...room }));
}

export async function getRoom(id) {
  return rooms.find(room => room.id === Number(id)) || null;
}

