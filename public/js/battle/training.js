// Shared by the fixed-step simulation and the training preview.
export const talentFactor=(rank,evolved)=>1+.031*(rank-1)+(evolved?.16:0)
export const rankFactor=rank=>1+.009*(rank-1)
