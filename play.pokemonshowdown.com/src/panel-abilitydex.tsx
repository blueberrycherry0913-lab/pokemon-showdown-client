/**
 * Pokedex Panel (fan game, 12/05/26; started as the "Ability-Dex")
 *
 * A right-side panel for the Pokemon selected in the teambuilder: animated sprite,
 * base stats (with a Comparison toggle against the official stats), and tabs for every ability and every move it
 * learns. Abilities and moves each have their own page.
 * In the fan game, Pokemon can have many abilities active at once, so the
 * teambuilder shows them here instead of making you pick one.
 *
 * The teambuilder (panel-teambuilder-team.tsx) calls `AbilityDexRoom.showPokemon()`
 * whenever a different Pokemon is selected; that also brings this panel to the
 * front of the right side when two panels are showing.
 *
 * UI only: this does not change how abilities work in battle.
 */

import { PS, PSRoom, type RoomID, type RoomOptions } from "./client-main";
import { PSIcon, PSPanelWrapper, PSRoomPanel } from "./panels";
import { Dex, toID, type ID, type ModdedDex } from "./battle-dex";
import { DexSearch } from "./battle-dex-search";
import { FANGAME_HIDDEN_TYPES, FANGAME_TYPES } from "./battle-dex-data";

export class AbilityDexRoom extends PSRoom {
	override readonly classType: string = 'abilitydex';
	species = '';
	/** show how each base stat differs from the official one instead of the stat itself */
	compare = false;
	/** show the official (canon) type chart's matchups instead of the fan game's */
	canonChart = false;
	/** fan game chart only: apply the Pokemon's "Type Reduction" abilities (e.g. Thick Fat) to the matchups */
	withAbilities = true;
	/** which tab of the type-matchup box is showing */
	matchupTab: 'defense' | 'offense' = 'defense';
	/** mod of the team's format (e.g. 'champions'), so abilities come from the right data */
	mod = '';
	/** the ability whose page is open (clicked on the Pokemon's page); '' = the Pokemon's page */
	ability = '';
	/** which list the Pokemon's page shows */
	listTab: 'abilities' | 'moves' = 'abilities';
	/** the move whose page is open (clicked in the Moves list); '' = none */
	move = '';
	/** text typed in the Moves list's filter box */
	moveFilter = '';
	// eslint-disable-next-line no-useless-constructor
	constructor(options: RoomOptions) {
		super(options);
	}

	/**
	 * Show `species` (from the team's `dex`) in the Pokedex, creating the
	 * panel if needed. When two panels are showing, it becomes the visible
	 * right panel, without taking keyboard focus away from the teambuilder.
	 */
	static showPokemon(species: string, dex: ModdedDex) {
		let room = PS.rooms['abilitydex'] as AbilityDexRoom | undefined;
		if (!room) {
			room = PS.addRoom({ id: 'abilitydex' as RoomID, autofocus: false }) as AbilityDexRoom | undefined;
			if (!room) return;
		}
		room.species = species;
		room.mod = dex.modid || '';
		room.ability = '';
		room.move = '';
		room.moveFilter = '';
		if (PS.leftPanelWidth && PS.rightPanel !== room) {
			PS.rightPanel = room;
			PS.update();
		}
		room.update(null);
	}

	/**
	 * Open `ability`'s page in the Pokedex (e.g. from an ability readout in a battle's chat). Its back arrow leads to
	 * `species` (the Pokemon whose ability it was) when given. Unlike showPokemon, this brings the Pokedex to the front.
	 */
	static showAbility(ability: string, species: string, mod: string) {
		PS.join('abilitydex' as RoomID);
		const room = PS.rooms['abilitydex'] as AbilityDexRoom | undefined;
		if (!room) return;
		if (species) room.species = species;
		if (mod) room.mod = mod;
		room.ability = ability;
		room.move = '';
		room.update(null);
	}
}

// Cards fill the panel's width: as many columns as fit, so fewer or more abilities just reflow
const LIST_STYLE = 'list-style:none;margin:0;padding:0;display:grid;' +
	'grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px';
const CARD_STYLE = 'padding:12px 16px;border:1px solid #888;border-radius:8px;' +
	'background:rgba(127,127,127,0.15);box-shadow:0 1px 3px rgba(0,0,0,0.3)';

const STAT_ROWS: [Dex.StatName, string][] = [
	['hp', 'HP'], ['atk', 'Atk'], ['def', 'Def'], ['spa', 'SpA'], ['spd', 'SpD'], ['spe', 'Spe'],
];
/** the one-button toggles (Stats/Comparison, Fan game/Canon, Abilities On/Off): translucent green outline for the default, red for the other */
function onOffStyle(on: boolean) {
	return 'padding:4px 14px;font-size:12pt;font-weight:bold;box-shadow:inset 0 0 0 2px ' +
		(on ? 'rgba(80,200,90,0.7)' : 'rgba(230,70,70,0.7)');
}
const BST_STYLE = 'display:flex;align-items:center;gap:10px;margin-top:10px;padding-top:8px;' +
	'border-top:1px solid #888;font-size:16pt';
const BOX_STYLE = 'box-sizing:border-box;padding:14px 18px;border:1px solid #888;border-radius:8px;' +
	'background:rgba(127,127,127,0.15);box-shadow:0 1px 3px rgba(0,0,0,0.3)';

/** Same hue scale as the teambuilder's stat bars: hsl hue 0 (red) to 180 (cyan) */
function statBarColor(stat: number) {
	return `hsl(${Math.min(Math.floor(stat * 180 / 255), 180)},85%,45%)`;
}

/**
 * Colour for how much a stat changed, on that same hue scale:
 * -30 or worse dark red, -20 red, -10 orange, -5 yellow, 0 to +5 green, +30 or more cyan.
 */
function changeColor(change: number) {
	const points: [number, number][] = [[-20, 0], [-10, 30], [-5, 60], [0, 120], [5, 120], [30, 180]];
	let hue = 180;
	if (change <= points[0][0]) {
		hue = 0;
	} else {
		for (let i = 1; i < points.length; i++) {
			const [x0, h0] = points[i - 1];
			const [x1, h1] = points[i];
			if (change <= x1) {
				hue = h0 + (h1 - h0) * (change - x0) / (x1 - x0);
				break;
			}
		}
	}
	// past -20 the red keeps getting darker, fully dark at -30
	const light = change >= -20 ? 52 : change <= -30 ? 32 : 32 + (change + 30) * 2;
	return `hsl(${Math.round(hue)},85%,${light}%)`;
}

function signed(n: number) {
	return n > 0 ? `+${n}` : `${n}`;
}

/** The teambuilder's type icon (the rounded Pokemon HOME / Sword & Shield style one), `scale` times larger */
function typeIcon(type: string, scale: number) {
	// Typeless moves (the Dances and Auras) have no icon to show
	if (type === '???') return <em style={`font-size:${Math.round(10 * scale)}pt;opacity:0.8`}>Typeless</em>;
	return <span style={`display:flex;align-items:center;height:18px;zoom:${scale}`}>
		<PSIcon type={type} new />
	</span>;
}

/**
 * Damage multiplier of each attacking type against a Pokemon with these types.
 * Fan game view: the fan game's own chart, without the types being merged away (Rock, Ground).
 * Canon view: the official chart, without the fan game's new types (Cosmic, Earth).
 */
function typeMatchups(types: readonly string[], canon: boolean, abilities: readonly string[] = []) {
	const fanChart = window.BattleTeambuilderTable?.fangame?.typeChart as
		{ [id: string]: { damageTaken: { [type: string]: number } } } | undefined;
	const abilityTable = window.BattleTeambuilderTable?.fangame?.abilityTypeMatchups as
		{ [id: string]: { [type: string]: number } } | undefined;
	const result: { type: string, mult: number }[] = [];
	for (const attacker of Dex.types.names()) {
		if (canon ? FANGAME_TYPES.includes(attacker) : FANGAME_HIDDEN_TYPES.includes(attacker)) continue;
		let mult = 1;
		for (const defender of types) {
			if (canon && FANGAME_TYPES.includes(defender)) continue;
			const damageTaken = (!canon && fanChart?.[toID(defender)]?.damageTaken) ||
				Dex.types.get(defender).damageTaken;
			switch (damageTaken?.[attacker]) {
			case 1: mult *= 2; break;
			case 2: mult *= 0.5; break;
			case 3: mult = 0; break;
			}
		}
		if (!canon) {
			for (const ability of abilities) mult *= abilityTable?.[toID(ability)]?.[attacker] ?? 1;
		}
		result.push({ type: attacker, mult });
	}
	return result;
}

/**
 * Damage multiplier of a Pokemon's STAB attacks (one per type it has) against each defending type:
 * the best result of its types. Same chart rules as typeMatchups (Fan game / Canon).
 */
function stabMatchups(types: readonly string[], canon: boolean) {
	const fanChart = window.BattleTeambuilderTable?.fangame?.typeChart as
		{ [id: string]: { damageTaken: { [type: string]: number } } } | undefined;
	const stabTypes = types.filter(type => !(canon && FANGAME_TYPES.includes(type)));
	const result: { type: string, mult: number }[] = [];
	for (const defender of Dex.types.names()) {
		if (canon ? FANGAME_TYPES.includes(defender) : FANGAME_HIDDEN_TYPES.includes(defender)) continue;
		const damageTaken: { [type: string]: number } | undefined =
			(!canon && fanChart?.[toID(defender)]?.damageTaken) || Dex.types.get(defender).damageTaken;
		let best = stabTypes.length ? -1 : 1;
		for (const attacker of stabTypes) {
			let mult = 1;
			switch (damageTaken?.[attacker]) {
			case 1: mult = 2; break;
			case 2: mult = 0.5; break;
			case 3: mult = 0; break;
			}
			if (mult > best) best = mult;
		}
		result.push({ type: defender, mult: best });
	}
	return result;
}

/** style of one tab of the matchup box (like a chat-room tab: the open one is raised and brighter) */
function tabStyle(active: boolean) {
	return 'padding:6px 20px;font-size:14pt;font-weight:bold;cursor:pointer;border:1px solid #888;' +
		'border-bottom:' + (active ? '1px solid #4a4f5c' : '1px solid #888') + ';border-radius:8px 8px 0 0;' +
		'margin-bottom:-1px;position:relative;color:inherit;' +
		(active ? 'background:#4a4f5c' : 'background:rgba(127,127,127,0.25);opacity:0.8');
}

/** the Abilities on/off switch, drawn as a tab at the top right of the matchup box: green outline = on, red = off */
function abilitiesTabStyle(on: boolean) {
	return 'margin-left:auto;padding:6px 20px;font-size:14pt;font-weight:bold;cursor:pointer;' +
		'border:1px solid #888;border-bottom:1px solid #888;border-radius:8px 8px 0 0;margin-bottom:-1px;' +
		'position:relative;color:inherit;background:rgba(127,127,127,0.25);' +
		'box-shadow:inset 0 0 0 2px ' + (on ? 'rgba(80,200,90,0.7)' : 'rgba(230,70,70,0.7)');
}

const MATCHUP_ROWS: [number, string, string][] = [
	[4, '4×', 'hsl(0,85%,45%)'],
	[2, '2×', 'hsl(30,85%,52%)'],
	[1, '1×', 'inherit'],
	[0.5, '½×', 'hsl(120,60%,50%)'],
	[0.25, '¼×', 'hsl(170,70%,50%)'],
	[0, '0×', 'hsl(200,20%,65%)'],
];

/** one Pokemon in the Shared Users list (a plain clickable row: icon + name) */
const USER_STYLE = 'display:flex;align-items:center;gap:4px;text-align:left;font-size:12pt;padding:2px 4px;' +
	'background:none;border:0;color:inherit;cursor:pointer';

/** Origin badge colors on the ability page (user, 12/09/26) */
const ORIGIN_COLORS: { [origin: string]: string } = {
	New: '#A35BEA', Nerfed: '#E04848', Buffed: '#3FB950', Reworked: '#3D8BFD', Renamed: '#E3B814',
};

/**
 * Every Pokemon that has `abilityName` (in this dex's data), in Pokedex order. Skips CAP / custom / Gigantamax
 * entries and fan-game-hidden debug species (TESTER has no abilities anyway).
 */
function abilityUsers(dex: ModdedDex, abilityName: string) {
	const users: Dex.Species[] = [];
	const seen: { [id: string]: true } = {};
	for (const id in window.BattlePokedex) {
		const species = dex.species.get(id);
		if (!species.exists || seen[species.id]) continue;
		if (['CAP', 'Custom', 'Gigantamax', 'LGPE'].includes(species.isNonstandard || '') || species.forme === 'Gmax') continue;
		if (!Object.values(species.abilities).includes(abilityName)) continue;
		seen[species.id] = true;
		users.push(species);
	}
	return users.sort((a, b) => a.num - b.num);
}

/** the format whose learnsets the Pokedex lists (the fan game's only team format) */
const DEX_FORMAT = 'gen9testingstandard' as ID;

/** every move `species` can learn, by name */
function learnableMoves(species: Dex.Species) {
	const search = new DexSearch('move', DEX_FORMAT, species.id);
	search.find('');
	const dex = Dex.mod('fangame' as ID);
	const moves: Dex.Move[] = [];
	const seen: { [id: string]: true } = {};
	for (const row of search.results || []) {
		if (row[0] !== 'move' || seen[row[1]]) continue;
		seen[row[1]] = true;
		const move = dex.moves.get(row[1]);
		if (move.exists) moves.push(move);
	}
	return moves.sort((a, b) => a.name.localeCompare(b.name));
}

const learnerCache: { [moveid: string]: Dex.Species[] } = {};
/** every Pokemon that can learn `move`, in Pokedex order */
function moveLearners(move: Dex.Move) {
	if (learnerCache[move.id]) return learnerCache[move.id];
	const search = new DexSearch('move', DEX_FORMAT).typedSearch!;
	const dex = Dex.mod('fangame' as ID);
	const learners: Dex.Species[] = [];
	const seen: { [id: string]: true } = {};
	for (const id in window.BattlePokedex) {
		const species = dex.species.get(id);
		if (!species.exists || seen[species.id] || species.battleOnly || species.forme === 'Gmax') continue;
		if (['CAP', 'Custom', 'Gigantamax', 'LGPE'].includes(species.isNonstandard || '')) continue;
		seen[species.id] = true;
		if (search.learns(species.id, move.id)) learners.push(species);
	}
	learners.sort((a, b) => a.num - b.num);
	// the data is still loading if nobody learns anything; don't remember that
	if (learners.length) learnerCache[move.id] = learners;
	return learners;
}

/** the numbers shown for a move, the same way the teambuilder's move list shows them */
function moveNumbers(move: Dex.Move) {
	let pp = move.pp > 20 ? 20 : move.pp;
	if (!move.noPPBoosts) pp = (pp / 5 + 1) * 4;
	return {
		power: move.category === 'Status' ? '\u2014' : `${move.basePower || '\u2014'}`,
		accuracy: move.accuracy && move.accuracy !== true ? `${move.accuracy}%` : '\u2014',
		pp: `${pp}`,
		priority: move.priority > 0 ? `+${move.priority}` : `${move.priority}`,
	};
}

const TARGET_NAMES: { [target: string]: string } = {
	normal: 'One adjacent Pok\u00e9mon', any: 'Any Pok\u00e9mon', adjacentFoe: 'One adjacent foe',
	allAdjacentFoes: 'Both adjacent foes', allAdjacent: 'Every adjacent Pok\u00e9mon', randomNormal: 'A random adjacent foe',
	self: 'The user', adjacentAlly: 'An adjacent ally', adjacentAllyOrSelf: 'The user or an ally',
	allies: 'The user and its allies', allySide: 'The user\u2019s side', foeSide: 'The foe\u2019s side',
	allyTeam: 'The user\u2019s team', all: 'The whole field', scripted: 'The last attacker',
};

/** category badge(s) of a move; Adaptive moves aren't Physical or Special until they're used */
function categoryIcon(move: Dex.Move) {
	if ((move.flags as { adaptive?: 1 }).adaptive) {
		return <strong style="font-size:10pt;border:1px solid #8e44ad;border-radius:4px;padding:0 4px">Adaptive</strong>;
	}
	return <img
		src={`${Dex.resourcePrefix}sprites/categories/${move.category}.png`} alt={move.category} title={move.category}
		width={32} height={14} class="pixelated"
	/>;
}

function subcategoryIcons(move: Dex.Move) {
	return <span dangerouslySetInnerHTML={{ __html: Dex.getSubcategoryIcons(move) }}></span>;
}

class AbilityDexPanel extends PSRoomPanel<AbilityDexRoom> {
	static readonly id = 'abilitydex';
	static readonly routes = ['abilitydex'];
	static readonly Model = AbilityDexRoom;
	static readonly location = 'right';
	static readonly icon = <i class="fa fa-book" aria-hidden></i>;
	static readonly title = 'Pokédex';

	renderAbilities() {
		const room = this.props.room;
		if (!room.species) {
			return <p class="ability-dex-empty">
				Select a Pok&eacute;mon in the teambuilder to see its abilities here.
			</p>;
		}
		const dex = room.mod ? Dex.mod(room.mod as ID) : Dex;
		const species = dex.species.get(room.species);
		if (!species.exists) {
			return <p class="ability-dex-empty">Unknown Pok&eacute;mon: {room.species}</p>;
		}

		// Canon view: the official typing, base stats and matchups of this Pokemon (abilities stay the fan game's)
		const shown = room.canonChart ? Dex.species.get(species.name) : species;
		const abilityTable = window.BattleTeambuilderTable?.fangame?.abilityTypeMatchups as
			{ [id: string]: unknown } | undefined;
		const typeAbilities = !room.canonChart && room.withAbilities && room.matchupTab === 'defense';
		const seen: { [name: string]: true } = {};
		const rows = [];
		// Hidden/Special slots aren't labeled: the Hidden Ability mechanic is being retired
		for (const name of Object.values(species.abilities)) {
			if (!name || seen[name]) continue;
			seen[name] = true;
			const ability = dex.abilities.get(name);
			// descriptions live in the (translatable) text data, not on the ability itself
			const text = dex.text.get(ability);
			// an ability that is changing the type chart (and the chart is showing it) glows green
			const changesChart = typeAbilities && !!abilityTable?.[toID(name)];
			rows.push(<li
				class="ability-dex-entry" key={name} data-ability={name} onClick={this.openAbility} title="Open this ability's page"
				style={CARD_STYLE + ';cursor:pointer' +
					(changesChart ? ';border-color:rgba(80,200,90,0.9);box-shadow:0 0 12px rgba(80,200,90,0.7)' : '')}
			>
				<strong style="display:block;font-size:20pt;margin-bottom:8px">{text.name || ability.name || name}</strong>
				<div class="ability-dex-desc" style="font-size:14pt;line-height:1.4">
					{text.desc || text.shortDesc || 'No description.'}
				</div>
			</li>);
		}

		return <>
			<h2 class="ability-dex-species" style="font-size:24pt;display:flex;align-items:center;gap:14px">
				<span>{species.name}</span>
				<span style="display:flex;align-items:center;gap:8px">
					{shown.types.map(type => typeIcon(type, 1.8))}
				</span>
			</h2>
			<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:stretch;margin-bottom:16px">
				{this.renderSprite(species)}
				{this.renderStats(shown)}
				{this.renderMatchups(shown, species)}
			</div>
			<div style="display:flex;gap:4px;border-bottom:1px solid #888;margin-bottom:12px">
				<button data-list="abilities" style={tabStyle(room.listTab === 'abilities')} onClick={this.switchList}>
					{rows.length} {rows.length === 1 ? 'Ability' : 'Abilities'}
				</button>
				<button data-list="moves" style={tabStyle(room.listTab === 'moves')} onClick={this.switchList}>
					Moves
				</button>
			</div>
			{room.listTab === 'moves' ? this.renderMoveList(species) : rows.length ?
				<ul class="ability-dex-list" style={LIST_STYLE}>{rows}</ul> :
				<p class="ability-dex-empty">No abilities.</p>}
		</>;
	}

	/** every move the Pokemon learns, with its whole description */
	renderMoveList(species: Dex.Species) {
		const dex = Dex.mod('fangame' as ID);
		const filter = toID(this.props.room.moveFilter);
		const all = learnableMoves(species);
		const moves = all.filter(move => !filter || move.id.includes(filter) || toID(move.type) === filter ||
			toID(move.category) === filter);
		return <>
			<input
				type="search" class="textbox" placeholder="Filter by name, type or category" value={this.props.room.moveFilter}
				onInput={this.filterMoves} style="width:100%;max-width:340px;margin-bottom:10px"
			/>
			<span style="margin-left:10px;opacity:0.7">{moves.length} of {all.length} moves</span>
			<ul class="ability-dex-list" style="list-style:none;margin:0;padding:0">
				{moves.map(move => {
					const numbers = moveNumbers(move);
					const text = dex.text.get(move);
					return <li
						key={move.id} data-move={move.id} onClick={this.openMove} title="Open this move's page"
						style={CARD_STYLE + ';cursor:pointer;margin-bottom:8px;padding:8px 14px'}
					>
						<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px">
							<strong style="font-size:15pt;min-width:170px">{move.name}</strong>
							{typeIcon(move.type, 1.2)}
							{categoryIcon(move)}
							<span>Power <strong>{numbers.power}</strong></span>
							<span>Accuracy <strong>{numbers.accuracy}</strong></span>
							<span>PP <strong>{numbers.pp}</strong></span>
							{!!move.priority && <span>Priority <strong>{numbers.priority}</strong></span>}
							{subcategoryIcons(move)}
						</div>
						<div style="font-size:12pt;line-height:1.35;margin-top:4px">
							{text.desc || text.shortDesc || 'No description.'}
						</div>
					</li>;
				})}
			</ul>
		</>;
	}

	/** a move's own page: its numbers, the whole description, and who else learns it */
	renderMovePage() {
		const room = this.props.room;
		const dex = Dex.mod('fangame' as ID);
		const move = dex.moves.get(room.move);
		const text = dex.text.get(move);
		const from = dex.species.get(room.species);
		const numbers = moveNumbers(move);
		const learners = moveLearners(move);
		const fact = (label: string, value: preact.ComponentChildren) => <div>
			<div style="font-size:11pt;opacity:0.7">{label}</div>
			<div style="font-size:15pt;font-weight:bold;min-height:22px">{value}</div>
		</div>;
		const tags = Dex.getSubcategoryIcons(move).match(/title="[^"]*"/g)?.map(tag => tag.slice(7, -1)) || [];
		return <>
			<h2 style="font-size:24pt;display:flex;align-items:center;gap:14px">
				<button
					class="button" onClick={this.closeMove} title={`Back to ${from.name}`}
					style="font-size:14pt;padding:4px 12px"
				>
					<i class="fa fa-arrow-left" aria-hidden></i>
				</button>
				<span>{move.name}</span>
				{typeIcon(move.type, 1.8)}
			</h2>
			<section
				style={BOX_STYLE + ';margin-bottom:14px;display:grid;gap:12px;' +
					'grid-template-columns:repeat(auto-fill,minmax(120px,1fr))'}
			>
				{fact('Category', categoryIcon(move))}
				{fact('Power', numbers.power)}
				{fact('Accuracy', numbers.accuracy)}
				{fact('PP', numbers.pp)}
				{fact('Priority', numbers.priority)}
				{fact('Target', TARGET_NAMES[move.target] || move.target)}
			</section>
			<section style={BOX_STYLE + ';margin-bottom:14px'}>
				<h3 style="margin:0 0 8px;font-size:15pt">Description</h3>
				<p style="margin:0;font-size:14pt;line-height:1.4">{text.desc || text.shortDesc || 'No description yet.'}</p>
			</section>
			{!!tags.length && <section style={BOX_STYLE + ';margin-bottom:14px'}>
				<h3 style="margin:0 0 8px;font-size:15pt">Sub-categories</h3>
				<p style="margin:0;font-size:13pt">{subcategoryIcons(move)} {tags.join(', ')}</p>
			</section>}
			<section style={BOX_STYLE + ';margin-bottom:14px'}>
				<h3 style="margin:0 0 8px;font-size:15pt">Learned by {learners.length} Pok&eacute;mon</h3>
				<div
					class="ability-dex-users"
					style={'max-height:320px;overflow-y:auto;display:grid;gap:4px 10px;' +
						'grid-template-columns:repeat(auto-fill,minmax(170px,1fr))'}
				>
					{learners.map(species => <button
						key={species.id} data-species={species.name} onClick={this.openSpecies}
						title={`Open ${species.name}`} style={USER_STYLE}
					>
						<PSIcon pokemon={species.name} /> {species.name}
					</button>)}
				</div>
			</section>
		</>;
	}

	switchList = (ev: Event) => {
		this.props.room.listTab = (ev.currentTarget as HTMLElement).getAttribute('data-list') as 'abilities' | 'moves';
		this.props.room.update(null);
	};

	filterMoves = (ev: Event) => {
		this.props.room.moveFilter = (ev.currentTarget as HTMLInputElement).value;
		this.props.room.update(null);
	};

	openMove = (ev: Event) => {
		this.props.room.move = (ev.currentTarget as HTMLElement).getAttribute('data-move') || '';
		this.props.room.update(null);
	};

	closeMove = () => {
		this.props.room.move = '';
		this.props.room.update(null);
	};

	renderSprite(species: Dex.Species) {
		// the same sprite the rest of the client uses: animated 2D (BW-style) when available
		const sprite = Dex.getSpriteData(species.name, true, { gen: 9, noScale: true });
		const scale = 2;
		return <div
			class="ability-dex-sprite" style={BOX_STYLE +
				';flex:0 0 auto;display:flex;align-items:center;justify-content:center;min-width:200px;min-height:300px'}
		>
			<img
				src={sprite.url} alt={species.name} width={Math.round(sprite.w * scale)}
				height={Math.round(sprite.h * scale)} style="image-rendering:pixelated"
			/>
		</div>;
	}

	renderMatchups(species: Dex.Species, fanSpecies: Dex.Species) {
		const canon = this.props.room.canonChart;
		const withAbilities = !canon && this.props.room.withAbilities;
		const abilities = Object.values(fanSpecies.abilities).filter((name, i, all) => all.indexOf(name) === i);
		const offense = this.props.room.matchupTab === 'offense';
		const matchups = offense ? stabMatchups(species.types, canon) :
			typeMatchups(species.types, canon, withAbilities ? abilities : []);
		// the tabs sit on top of the box without moving it; the Abilities toggle is glued to the box's bottom right
		return <div
			class="ability-dex-matchups" style={BOX_STYLE + ';flex:1 1 260px;min-width:240px;position:relative;' +
				'min-height:300px;display:flex;flex-direction:column'}
		>
			<div style="position:absolute;left:14px;right:14px;bottom:100%;display:flex;gap:4px">
				<button data-tab="defense" style={tabStyle(!offense)} onClick={this.switchTab}>Defense</button>
				<button data-tab="offense" style={tabStyle(offense)} onClick={this.switchTab}>Offense</button>
				{!canon && !offense && <button
					style={abilitiesTabStyle(withAbilities)} onClick={this.toggleAbilities}
				>
					Abilities
				</button>}
			</div>
			<div style="flex:1 1 auto">
				{MATCHUP_ROWS.map(([mult, label, color]) => {
					const types = matchups.filter(m => m.mult === mult);
					if (!types.length) return null;
					return <div style="display:flex;align-items:flex-start;gap:11px;margin:10px 0">
						<strong style={`flex:0 0 50px;font-size:17pt;line-height:25px;color:${color}`}>{label}</strong>
						<span style="flex:1 1 auto;display:flex;flex-wrap:wrap;gap:7px 9px">
							{types.map(m => typeIcon(m.type, 1.4))}
						</span>
					</div>;
				})}
			</div>
		</div>;
	}

	openAbility = (ev: Event) => {
		this.props.room.ability = (ev.currentTarget as HTMLElement).getAttribute('data-ability') || '';
		this.props.room.update(null);
	};

	closeAbility = () => {
		this.props.room.ability = '';
		this.props.room.update(null);
	};

	openSpecies = (ev: Event) => {
		this.props.room.species = (ev.currentTarget as HTMLElement).getAttribute('data-species') || '';
		this.props.room.ability = '';
		this.props.room.move = '';
		this.props.room.moveFilter = '';
		this.props.room.update(null);
	};

	/**
	 * Ability page (12/09/26): name + Origin, then Description, Extra Data (only when there is some; the sheet's
	 * "Hard Data" column), Shared Users and Changes boxes. The design
	 * sheet info comes from the server's fangame ability data (BattleText.en.Abilities[id].fangame, see
	 * build-translations and the server's tools/fangame/sync-ability-info.js).
	 */
	renderAbilityPage() {
		const room = this.props.room;
		const dex = room.mod ? Dex.mod(room.mod as ID) : Dex;
		const ability = dex.abilities.get(room.ability);
		const text = dex.text.get(ability);
		const info = (BattleText.en?.Abilities?.[ability.id]?.fangame || {}) as {
			origin?: string, hardData?: string, changes?: string, renamedFrom?: string,
		};
		const from = dex.species.get(room.species);
		const users = abilityUsers(dex, ability.name).filter(species => species.id !== from.id);
		const changes = [
			info.renamedFrom && `Renamed from ${info.renamedFrom}.`,
			info.changes,
		].filter(Boolean).join(' ');
		const originColor = ORIGIN_COLORS[info.origin || ''] || '#999999';
		const box = (title: string, body: preact.ComponentChildren, extra = '') => <section
			style={BOX_STYLE + ';margin-bottom:14px' + extra}
		>
			<h3 style="margin:0 0 8px;font-size:15pt">{title}</h3>
			{body}
		</section>;
		const para = (value: string | undefined, empty: string) => value ?
			<p style="margin:0;font-size:14pt;line-height:1.4">{value}</p> :
			<p style="margin:0;font-size:13pt;opacity:0.6;font-style:italic">{empty}</p>;
		return <>
			<h2 style="font-size:24pt;display:flex;align-items:center;gap:14px">
				<button
					class="button" onClick={this.closeAbility} title={`Back to ${from.name}`}
					style="font-size:14pt;padding:4px 12px"
				>
					<i class="fa fa-arrow-left" aria-hidden></i>
				</button>
				<span>{ability.name || room.ability}</span>
				{info.origin && <small style={`font-size:13pt;font-weight:bold;color:${originColor};` +
					`border:2px solid ${originColor};border-radius:6px;padding:1px 8px`}
				>{info.origin}</small>}
			</h2>
			{box('Description', para(text.desc || text.shortDesc, 'No description yet.'))}
			{info.hardData && box('Extra Data', para(info.hardData, ''))}
			{box(`Shared Users: ${users.length} other Pok\u00e9mon`, <div
				class="ability-dex-users"
				style="height:150px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:4px 10px"
			>
				{users.map(species => <button
					key={species.id} data-species={species.name} onClick={this.openSpecies}
					title={`Open ${species.name}`}
					style={USER_STYLE}
				>
					<PSIcon pokemon={species.name} /> {species.name}
				</button>)}
			</div>)}
			{box('Changes', para(changes,
				info.origin === 'New' ? 'New ability: there is no base-game version.' : 'No changes from the base game.'))}
		</>;
	}

	switchTab = (ev: Event) => {
		const tab = (ev.currentTarget as HTMLElement).getAttribute('data-tab') as 'defense' | 'offense';
		if (tab === this.props.room.matchupTab) return;
		this.props.room.matchupTab = tab;
		this.props.room.update(null);
	};

	toggleChart = () => {
		this.props.room.canonChart = !this.props.room.canonChart;
		this.props.room.update(null);
	};

	toggleAbilities = () => {
		this.props.room.withAbilities = !this.props.room.withAbilities;
		this.props.room.update(null);
	};

	toggleCompare = () => {
		this.props.room.compare = !this.props.room.compare;
		this.props.room.update(null);
	};

	renderStats(species: Dex.Species) {
		const room = this.props.room;
		const canon = Dex.species.get(species.name).baseStats;
		const stats = species.baseStats;
		const compare = room.compare && !room.canonChart;
		let total = 0;
		let canonTotal = 0;
		const rows = STAT_ROWS.map(([stat, label]) => {
			const value = stats[stat];
			total += value;
			canonTotal += canon[stat];
			const change = value - canon[stat];
			return <div style="display:flex;align-items:center;gap:10px;margin:6px 0;font-size:15pt">
				<em style="width:54px;font-style:normal;font-weight:bold">{label}</em>
				<span style="flex:1 1 auto;height:14px;background:rgba(127,127,127,0.25);border-radius:7px;overflow:hidden">
					<span style={`display:block;height:100%;width:${Math.min(value * 100 / 255, 100)}%;` +
						`background:${compare ? changeColor(change) : statBarColor(value)}`}
					></span>
				</span>
				{compare ? (
					<strong style={`width:64px;text-align:right;color:${changeColor(change)}`}>
						{change === 0 ? '±0' : signed(change)}
					</strong>
				) : (
					<strong style="width:64px;text-align:right">{value}</strong>
				)}
			</div>;
		});
		const totalChange = total - canonTotal;
		return <div
			class="ability-dex-stats" style={BOX_STYLE + ';flex:0 1 320px;min-width:260px;min-height:300px;' +
				'display:flex;flex-direction:column'}
		>
			<div>{rows}</div>
			<div style={BST_STYLE}>
				<em style="width:54px;font-style:normal;font-weight:bold">BST</em>
				<span style="flex:1 1 auto"></span>
				{compare ? (
					<strong style={`text-align:right;color:${changeColor(totalChange / 3)}`}>
						{totalChange === 0 ? '±0' : signed(totalChange)} ({total})
					</strong>
				) : (
					<strong style="text-align:right">{total}</strong>
				)}
			</div>
			<div style="margin-top:auto;padding-top:12px;display:flex;gap:6px">
				{!room.canonChart && <button class="button" style={onOffStyle(!compare)} onClick={this.toggleCompare}>
					{compare ? 'Comparison' : 'Stats'}
				</button>}
			</div>
		</div>;
	}

	override render() {
		const room = this.props.room;
		return <PSPanelWrapper room={room}><div class="pad ability-dex">
			<button class="button" style="float:right;font-size:10pt;margin-top:3px" name="closeRoom">
				<i class="fa fa-times" aria-hidden></i> Close
			</button>
			<button
				class="button" style={onOffStyle(!room.canonChart) + ';float:right;font-size:10pt;padding:2px 10px;margin:3px 8px 0 0'}
				onClick={this.toggleChart}
			>
				{room.canonChart ? 'Canon' : 'Fan game'}
			</button>
			<h1>Pok&eacute;dex</h1>
			{room.ability ? this.renderAbilityPage() : room.move ? this.renderMovePage() : this.renderAbilities()}
		</div></PSPanelWrapper>;
	}
}

PS.addRoomType(AbilityDexPanel);
