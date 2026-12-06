/**
 * Ability-Dex Panel (fan game, 12/05/26)
 *
 * A right-side panel that lists every ability the Pokemon selected in the
 * teambuilder has. In the fan game, Pokemon can have many abilities active at
 * once, so the teambuilder shows them here instead of making you pick one.
 *
 * The teambuilder (panel-teambuilder-team.tsx) calls `AbilityDexRoom.showPokemon()`
 * whenever a different Pokemon is selected; that also brings this panel to the
 * front of the right side when two panels are showing.
 *
 * UI only: this does not change how abilities work in battle.
 */

import { PS, PSRoom, type RoomID, type RoomOptions } from "./client-main";
import { PSPanelWrapper, PSRoomPanel } from "./panels";
import { Dex, type ID, type ModdedDex } from "./battle-dex";

export class AbilityDexRoom extends PSRoom {
	override readonly classType: string = 'abilitydex';
	species = '';
	/** mod of the team's format (e.g. 'champions'), so abilities come from the right data */
	mod = '';
	// eslint-disable-next-line no-useless-constructor
	constructor(options: RoomOptions) {
		super(options);
	}

	/**
	 * Show `species` (from the team's `dex`) in the Ability-Dex, creating the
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
		if (PS.leftPanelWidth && PS.rightPanel !== room) {
			PS.rightPanel = room;
			PS.update();
		}
		room.update(null);
	}
}

const SLOT_LABELS: { [slot: string]: string } = {
	0: '',
	1: '',
	H: 'Hidden',
	S: 'Special',
};

class AbilityDexPanel extends PSRoomPanel<AbilityDexRoom> {
	static readonly id = 'abilitydex';
	static readonly routes = ['abilitydex'];
	static readonly Model = AbilityDexRoom;
	static readonly location = 'right';
	static readonly icon = <i class="fa fa-book" aria-hidden></i>;
	static readonly title = 'Ability-Dex';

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

		const seen: { [name: string]: true } = {};
		const rows = [];
		for (const [slot, name] of Object.entries(species.abilities)) {
			if (!name || seen[name]) continue;
			seen[name] = true;
			const ability = dex.abilities.get(name);
			// descriptions live in the (translatable) text data, not on the ability itself
			const text = dex.text.get(ability);
			const label = SLOT_LABELS[slot] ?? '';
			rows.push(<li class="ability-dex-entry" key={name}>
				<strong>{text.name || ability.name || name}</strong>
				{label && <small class="ability-dex-tag"> ({label})</small>}
				<div class="ability-dex-desc">{text.shortDesc || text.desc || 'No description.'}</div>
			</li>);
		}

		return <>
			<h2 class="ability-dex-species">
				<span class="picon" style={Dex.getPokemonIcon(species.name) + ';display:inline-block;vertical-align:middle'}></span> {}
				{species.name}
			</h2>
			<p class="ability-dex-count">
				{rows.length} {rows.length === 1 ? 'ability' : 'abilities'}
			</p>
			{rows.length ? <ul class="ability-dex-list">{rows}</ul> : <p class="ability-dex-empty">No abilities.</p>}
		</>;
	}

	override render() {
		const room = this.props.room;
		return <PSPanelWrapper room={room}><div class="pad ability-dex">
			<button class="button" style="float:right;font-size:10pt;margin-top:3px" name="closeRoom">
				<i class="fa fa-times" aria-hidden></i> Close
			</button>
			<h1>Ability-Dex</h1>
			{this.renderAbilities()}
		</div></PSPanelWrapper>;
	}
}

PS.addRoomType(AbilityDexPanel);
