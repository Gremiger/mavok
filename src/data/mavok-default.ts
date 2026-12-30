import type { Character } from "@/lib/types";
import { CURRENT_DATA_VERSION } from "@/lib/types";

export const MAVOK_DEFAULT: Character = {
  _version: CURRENT_DATA_VERSION,
  id: "mavok-1",
  meta: {
    name: "Mavok Toro-de-casa Toduk-Rojum",
    level: 1,
    class: "Bárbaro",
    subclass: null,
    species: "Goliath",
    giantAncestry: "Stone Giant",
    background: "Farmer",
    originFeat: "Tough",
    origin: "Karrum-Barra",
    age: 23,
    proficiencyBonus: 2,
    inspiration: false,
    appearance:
      "Mavok es un joven goliath enorme, ancho y pesado, con el cuerpo de un trabajador agrícola y no el de un guerrero entrenado. Tiene hombros poderosos, brazos gruesos, piernas fuertes y manos enormes llenas de callos.\n\nSu rostro tiene rasgos duros y monumentales: mandíbula ancha, pómulos marcados, nariz grande y cejas pesadas. A pesar de su apariencia intimidante, suele mostrar una expresión mansa y tranquila. Cuando escucha los susurros de la tierra, sus ojos verde apagado se vuelven distantes, desenfocados y perturbadores.\n\nSu piel es gris piedra con subtonos terrosos y vetas minerales oscuras en el cuello y los antebrazos. Tiene cabello oscuro y grueso hasta la nuca, con una única trenza lateral, y una barba corta e irregular.\n\nTiene un viejo corte de hoz en un antebrazo y una cicatriz de cornada cerca del hombro o el pecho.\n\nViste una túnica gruesa de lana, pantalones amplios de trabajo, botas reforzadas, un delantal corto, telas superpuestas en la cintura, vendas gastadas y una piel de cabra sobre un hombro. Sus prendas están remendadas y utilizan tonos marrón, gris, verde musgo, beige y rojo apagado.",
    personalityTrait:
      "Mavok trata a los animales, niños y miembros vulnerables del grupo como si pertenecieran a su propio hogar. Es torpe al demostrar afecto, pero extremadamente cuidadoso y protector.",
    ideal:
      'Familia. Quienes comparten comida y fuego deben cuidarse entre sí. "Grupo come junto. Grupo familia."',
    bond: "Kraven Traegrano Toduk-Rojum fue visto por última vez en Mourningful. Mavok debe encontrarlo o devolver su cuerda roja a Karrum-Barra.",
    flaw: "Cuando la tierra susurra, Mavok puede desconectarse de la realidad, distraerse o actuar siguiendo una lógica que nadie más comprende.",
    backstory:
      'Mavok nació en Karrum-Barra, un pueblo goliath de granjeros, pastores y constructores ubicado al noroeste de Mourningful. Pertenece a los Toduk-Rojum, una familia numerosa cuyo distintivo es una cuerda roja trenzada.\n\nRecibió el apodo Toro-de-casa por su enorme fuerza, su carácter manso y su habilidad para cuidar animales y proteger a su familia.\n\nCuando las cosechas comenzaron a morir y los animales enfermaron, su hermano Kraven Traegrano viajó hacia Mourningful en busca de comida, semillas y respuestas. Tiempo después llegó la noticia de que un goliath con la cuerda roja familiar había sido visto en la ciudad, pero Kraven nunca regresó.\n\nMientras esperaba, Mavok empezó a escuchar susurros provenientes de la tierra. Cavaba de noche, hablaba con piedras y comenzó a representar un peligro involuntario para Karrum-Barra. Su familia decidió enviarlo a buscar a Kraven, tanto por su fuerza como para alejarlo de la aldea.\n\nEn el camino hacia Mourningful, Mavok fue atacado y recibió ayuda de Taruq, un orco berserker que buscaba sabiduría para liderar a su pueblo. Mavok había crecido escuchando historias terribles sobre los orcos, pero Taruq contradijo todo lo que creía saber.\n\nAhora ambos viajan juntos.\n\n"No sé si orcos buenos. Taruq bueno."',
    goals: [
      "Encontrar a Kraven Traegrano Toduk-Rojum.",
      "Conseguir comida, semillas o ayuda para Karrum-Barra.",
      "Descubrir por qué la tierra de su pueblo está enferma.",
      "Comprender o silenciar los susurros bajo el suelo.",
      "Proteger a Taruq y a su nueva familia de camino.",
    ],
    portraitDataUrl: null,
  },
  attributes: { str: 17, dex: 14, con: 14, int: 8, wis: 12, cha: 10 },
  combat: {
    maxHp: 16,
    currentHp: 16,
    tempHp: 0,
    armorClass: 14,
    initiative: 2,
    speed: 35,
    passivePerception: 13,
    hitDice: { total: 1, remaining: 1, die: "d12" },
    deathSaves: { successes: 0, failures: 0 },
    conditions: [],
    recklessActive: false,
    exhaustionLevel: 0,
  },
  resources: {
    rpiRages: { total: 2, remaining: 2, active: false, slots: [true, true] },
    healerKit: { total: 10, remaining: 10 },
    stoneEndurance: { total: 2, remaining: 2 },
    largeForm: { total: 1, remaining: 1, active: false },
    warriorDiceSpent: 0,
  },
  savingThrows: {
    str: { proficient: true },
    dex: { proficient: false },
    con: { proficient: true },
    int: { proficient: false },
    wis: { proficient: false },
    cha: { proficient: false },
  },
  skills: {
    acrobatics: { attribute: "dex", proficient: false },
    animalHandling: { attribute: "wis", proficient: true },
    arcana: { attribute: "int", proficient: false },
    athletics: { attribute: "str", proficient: true },
    deception: { attribute: "cha", proficient: false },
    history: { attribute: "int", proficient: false },
    insight: { attribute: "wis", proficient: false },
    intimidation: { attribute: "cha", proficient: false },
    investigation: { attribute: "int", proficient: false },
    medicine: { attribute: "wis", proficient: false },
    nature: { attribute: "int", proficient: true },
    perception: { attribute: "wis", proficient: true },
    performance: { attribute: "cha", proficient: false },
    persuasion: { attribute: "cha", proficient: false },
    religion: { attribute: "int", proficient: false },
    sleightOfHand: { attribute: "dex", proficient: false },
    stealth: { attribute: "dex", proficient: false },
    survival: { attribute: "wis", proficient: false },
  },
  proficiencies: {
    armor: ["Light Armor", "Medium Armor", "Shields"],
    weapons: ["Simple Weapons", "Martial Weapons"],
    tools: ["Carpenter's Tools"],
    languages: ["Common", "Giant"],
  },
  features: [
    {
      name: "Rage",
      source: "Bárbaro",
      description:
        "Bonus Action para entrar en Rage (no puedes llevar Heavy Armor). " +
        "2 usos — recuperas 1 uso tras descanso corto, todos tras descanso largo. " +
        "Mientras activo: +2 daño en ataques de Fuerza (arma o Unarmed Strike), " +
        "Resistencia a Bludgeoning/Piercing/Slashing, Ventaja en pruebas y salvaciones de FUE. " +
        "No puedes concentrarte ni lanzar hechizos. " +
        "La Rage termina al final de tu siguiente turno salvo que la extiendas atacando, " +
        "forzando una salvación o gastando una Bonus Action. " +
        "Máximo 10 minutos. Termina antes si equipas Heavy Armor o quedas Incapacitated.",
      level: 1,
    },
    {
      name: "Unarmored Defense",
      source: "Bárbaro",
      description:
        "Sin armadura: AC = 10 + DEX mod + CON mod. Compatible con escudo.",
      level: 1,
    },
    {
      name: "Weapon Mastery",
      source: "Bárbaro",
      description:
        "Conoce las propiedades de maestría de 2 armas: Maul (Topple) y Handaxe (Vex).",
      level: 1,
    },
    {
      name: "Giant Ancestry: Stone Giant",
      source: "Goliath",
      description:
        "Descendiente de Stone Giants. Boon elegido: Stone's Endurance. " +
        "Usos iguales a tu Proficiency Bonus; se recuperan todos en un descanso largo.",
      level: 1,
    },
    {
      name: "Stone's Endurance",
      source: "Goliath",
      description:
        "Reacción: cuando recibes daño, tira 1d12 y añade tu modificador de CON. " +
        "Reduce el daño entrante por ese total. Usos: 2 por descanso largo.",
      level: 1,
    },
    {
      name: "Powerful Build",
      source: "Goliath",
      description:
        "Ventaja en pruebas para finalizar Grappled. Cuenta como una categoría de tamaño superior para capacidad de carga.",
      level: 1,
    },
    {
      name: "Large Form",
      source: "Goliath",
      description:
        "A partir del nivel 5: Bonus Action para adoptar forma Large si hay espacio suficiente. " +
        "Dura 10 minutos o hasta cancelarla (sin acción). Durante la transformación: " +
        "Ventaja en pruebas de FUE y +10 ft a tu Velocidad. 1 uso por descanso largo.",
      level: 5,
    },
    {
      name: "Tough",
      source: "Dote",
      description:
        "El máximo de HP aumenta en el doble del nivel. A nivel 1: +2 HP.",
      level: 1,
    },
  ],
  attacks: [
    {
      id: "maul",
      name: "Maul",
      attackBonus: 5,
      damage: "2d6+3",
      damageType: "Bludgeoning",
      range: "5 ft",
      properties: ["Heavy", "Two-Handed"],
      mastery: "Topple",
      masteryEffect: "El objetivo hace una salvación de CON o queda Prone.",
      masterySaveDC: 13,
      versatileDamage: null,
    },
    {
      id: "handaxe-melee",
      name: "Handaxe (melee)",
      attackBonus: 5,
      damage: "1d6+3",
      damageType: "Slashing",
      range: "5 ft",
      properties: ["Light", "Thrown"],
      mastery: "Vex",
      masteryEffect:
        "El siguiente ataque contra el objetivo tiene ventaja.",
      masterySaveDC: null,
      versatileDamage: null,
    },
    {
      id: "handaxe-thrown",
      name: "Handaxe (thrown)",
      attackBonus: 5,
      damage: "1d6+3",
      damageType: "Slashing",
      range: "20/60 ft",
      properties: ["Light", "Thrown"],
      mastery: "Vex",
      masteryEffect:
        "El siguiente ataque contra el objetivo tiene ventaja.",
      masterySaveDC: null,
      versatileDamage: null,
    },
    {
      id: "javelin",
      name: "Javelin",
      attackBonus: 5,
      damage: "1d6+3",
      damageType: "Piercing",
      range: "30/120 ft",
      properties: ["Thrown"],
      mastery: null,
      masteryEffect: null,
      masterySaveDC: null,
      versatileDamage: null,
    },
    {
      id: "sickle",
      name: "Sickle",
      attackBonus: 5,
      damage: "1d4+3",
      damageType: "Slashing",
      range: "5 ft",
      properties: ["Light"],
      mastery: null,
      masteryEffect: null,
      masterySaveDC: null,
      versatileDamage: null,
    },
  ],
  inventory: [
    { id: "inv-1", name: "Maul", quantity: 1, weight: 10, value: null, category: "weapon", equipped: true, description: "Herramienta agrícola y de cantería para clavar postes, romper piedra y reparar estructuras.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-2", name: "Handaxe", quantity: 2, weight: 2, value: null, category: "weapon", equipped: true, description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-3", name: "Javelin", quantity: 4, weight: 2, value: null, category: "weapon", equipped: true, description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-4", name: "Explorer's Pack", quantity: 1, weight: null, value: null, category: "gear", equipped: false, description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-5", name: "Sickle", quantity: 1, weight: 2, value: null, category: "weapon", equipped: false, description: "Herramienta de trabajo y recuerdo de Karrum-Barra.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-6", name: "Carpenter's Tools", quantity: 1, weight: 8, value: null, category: "gear", equipped: false, description: "Para reparar cercos, corrales, carros y estructuras agrícolas.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-7", name: "Healer's Kit", quantity: 1, weight: 3, value: null, category: "consumable", equipped: false, description: "10 usos.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-8", name: "Iron Pot", quantity: 1, weight: 10, value: null, category: "gear", equipped: false, description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-9", name: "Shovel", quantity: 1, weight: 5, value: null, category: "gear", equipped: false, description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-10", name: "Traveler's Clothes", quantity: 1, weight: 4, value: null, category: "gear", equipped: true, description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-11", name: "Cuerda roja trenzada", quantity: 1, weight: null, value: null, category: "personal", equipped: true, description: "De los Toduk-Rojum, atada a la muñeca.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-12", name: "Cuerda roja en trenza lateral", quantity: 1, weight: null, value: null, category: "personal", equipped: true, description: "Entretejida en su trenza lateral.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-13", name: "Cuerda roja en maul", quantity: 1, weight: null, value: null, category: "personal", equipped: true, description: "Enrollada alrededor del mango del maul.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-14", name: "Cuerda roja para Kraven", quantity: 1, weight: null, value: null, category: "personal", equipped: false, description: "Un tramo adicional reservado para Kraven.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-15", name: "Piedra de Karrum-Barra", quantity: 1, weight: null, value: null, category: "personal", equipped: true, description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
    { id: "inv-16", name: "Bolsa con semillas", quantity: 1, weight: null, value: null, category: "personal", equipped: false, description: "Del último cultivo sano de su familia.", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null, baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false },
  ],
  currency: { cp: 0, sp: 0, ep: 0, gp: 30, pp: 0 },
  notes: { world: [], npcs: [], quests: [], journal: [], quick: [] },
  levelUpHistory: [],
  quickActions: [{ type: "rage" }, { type: "hpAdjust" }],
  weaponMasteryUsedThisRest: false,
};
