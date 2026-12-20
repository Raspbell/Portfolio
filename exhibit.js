'use strict';
window.scenes = {};
// One identifier links the playable scene, portfolio entry and source game.
const arcade = [
  ['swing','star'],['beastack','fox'],['scenery','piece0'],
  ['typing','terminal'],['one','digit'],['core','nucleus']
].map(([id,sprite])=>({id,sprite,work:portfolioWorks.find(work=>work.id===id)}));
const stageIcon = entry => '<img src="assets/pixel/'+entry.sprite+'.png" alt="">';
