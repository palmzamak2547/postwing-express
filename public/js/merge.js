import {ownsUnit} from './roster.js'

// Selection is local. Only the server may open a mystery letter.
export const MERGE_LIMIT=5
export const FORGE_LIMIT=5
export const isMergeId=id=>/^fm[0-9a-f]{16}x?$/.test(id)
export function defaultPair(p,left,right){
 const roster=Object.keys(p.units).map(k=>/^\d+$/.test(k)?+k:k)
 const choices=[...p.team,...roster].filter(id=>ownsUnit(p,id))
 const first=ownsUnit(p,left)?left:choices[0]
 const second=ownsUnit(p,right)&&right!==first?right:choices.find(id=>id!==first)
 return [first,second]
}
