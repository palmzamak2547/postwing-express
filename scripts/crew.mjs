// Editorial source. The compact ESM table keeps fetches out of the simulation.
import fs from 'node:fs'
import {ROLES,TALENTS} from '../public/js/battle/catalog.js'
const stories=`An orange tabby determined to deliver faster than you can say “just a second”.
Counts the whole crew twice before crossing the street.
Carries star-shaped plasters for anyone having a hard day.
A little penguin learning to fly on a wind of his own.
Thinks the starting whistle is a little late.
Always packs a lunch for the last courier on the route.
Has a name for every puddle in town.
Knows every address by the sound of its echo.
The drummer who sets the pace for the entire parade.
A skating penguin who has never delivered melted ice cream.
An otter mechanic with a spare nut for every problem.
Counts lightning bolts instead of sheep.
Keeps a secret shortcut map inside his cap.
Shares a leaf umbrella with anyone caught in the rain.
Brings emergency medicine and a cup of tea.
Inspects every postbox in the kingdom before breakfast.
Can trace a single kite string through a sky full of silk.
Loves the tiny holes along a row of stamps.
A panda with a pocket full of pickled plums.
An otter captain with a long-tail boat.
Sings lead in the reef choir.
Speeds up at every bend on the spice run.
Threads jasmine garlands on the ferry.
An owl who wakes up early to see the last star.
Runs a bakery with bear paws made for hot trays.
Grows vines that catch stray ink.
A tightrope artist who practices on the washing line.
Never leaves a wok without tasting the last bite.
A stone rhino who will keep a promise forever.
Never misses a shot with a trusty little camera.
Wraps every parcel in a perfect bow.
Spins records at the bell tower after dark.
Writes in sparks instead of ink.
Likes a little too much fizz in a soda.
A gem cutter who judges angles from the sky.
Grows garden greens in a shell.
Sells seeds by the thimble.
Saves a full honey jar for difficult days.
One sneeze clears a cloudy sky.
A raccoon accountant who never forgets the change.
Races gulls along the beach.
A station elephant who never leaves a passenger behind.
A diving medic who always remembers to breathe.
Spins the prize wheel but trusts skill over luck.
A printer who turns ink stains into maps.
A white tiger who can hear a snowflake land.
Guides the dawn patrol through thick fog.
A carpenter who never needs a second try.
The calmest tea brewer on the river.
Keeps the signs lit in every alley.
Can fold a map of the entire sky.
A fox with a bottle full of orchard echoes.
Drives a tuk-tuk through the narrowest shortcut.
Builds bridges and waits until the last traveler is across.
Plays a harp strung with starlight.
A detective who never lets a letter go missing.
Lights the fairground lanterns one breath at a time.
A quiet cat with a very long telescope.
Jumps between islands just for fun.
Leads the station marching band.
Mends broken hearts with a needle and thread.
Runs a tofu cart and a relay team.
Hears whole oceans in a seashell.
Carves wax seals with the steadiest claws.
A guide between the constellations.
An ancient turtle carrying the map library.
Wakes the crew just before the sun rises.
Keeps the mail satellites in orbit.
Squeezes fresh juice with both paws.
Climbs power poles from dusk to dawn.
Carries letters from one day into the next.
The postmaster who never leaves a friend behind.`.split('\n')
const data=fs.readFileSync(new URL('../public/data/crew.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1)
if(data.length!==stories.length)throw Error('bio alignment')
const rows=data.map((row,index)=>{
 const [id,key,th,kind,role,skill,rarity,hue,accent,story]=row.split('\t')
 if(+id!==index||!ROLES[role]||!TALENTS[skill]||!story||!/^[A-F0-9]{6}$/.test(hue))throw Error('crew '+id)
 return [key,th,kind,role,skill,+rarity,'#'+hue,'#'+accent,story,stories[index]]
})
fs.writeFileSync(new URL('../public/js/crew.js',import.meta.url),'// Compiled from crew.tsv by scripts/crew.mjs\nexport default [\n'+rows.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n')
console.log('Validated',rows.length,'couriers,',new Set(rows.map(a=>a[2])).size,'silhouettes')
