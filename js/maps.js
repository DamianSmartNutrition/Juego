const MAP_COUNT = 20;
const GRID_SIZE = 8;
const ROCK_COUNT = 5;
const ACID_COUNT = 4;

function createMap(seed) {
	let value = seed;
	const random = () => {
		value = (value * 1664525 + 1013904223) % 4294967296;
		return value / 4294967296;
	};
	const tiles = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => ({
		x: Math.floor(index / GRID_SIZE),
		y: index % GRID_SIZE
	}));

	for (let index = tiles.length - 1; index > 0; index--) {
		const swapIndex = Math.floor(random() * (index + 1));
		[tiles[index], tiles[swapIndex]] = [tiles[swapIndex], tiles[index]];
	}

	return {
		ruins: tiles.slice(0, ROCK_COUNT),
		acidPools: tiles.slice(ROCK_COUNT, ROCK_COUNT + ACID_COUNT)
	};
}

const MAPS = Array.from({ length: MAP_COUNT }, (_, index) => ({
	index,
	...createMap((index + 1) * 1013)
}));

export function getRandomMap(previousIndex, player) {
	const candidates = MAPS.filter(map => map.index !== previousIndex);
	const selected = candidates[Math.floor(Math.random() * candidates.length)];
	const occupied = [...selected.ruins, ...selected.acidPools];
	const playerPosition = occupied.some(tile => tile.x === player.x && tile.y === player.y)
		? Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => ({
			x: Math.floor(index / GRID_SIZE),
			y: index % GRID_SIZE
		}))
			.filter(tile => !occupied.some(obstacle => obstacle.x === tile.x && obstacle.y === tile.y))
			.sort((a, b) =>
				Math.abs(a.x - player.x) + Math.abs(a.y - player.y) -
				Math.abs(b.x - player.x) - Math.abs(b.y - player.y)
			)[0]
		: { x: player.x, y: player.y };

	return {
		mapIndex: selected.index,
		playerPosition,
		ruins: selected.ruins.map(tile => ({ ...tile })),
		acidPools: selected.acidPools.map(tile => ({ ...tile }))
	};
}
