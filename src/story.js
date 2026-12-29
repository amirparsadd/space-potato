export const chapters = [
  [0, 'The night shift', 'Mission Control wants one hash brown. You have the entire night and a very expensive grater.'],
  [1, 'First contact', 'A voice crackles over the radio. “That was Gary.”'],
  [3, 'The witnesses', 'Three little faces appear at the porthole. One of them is taking notes.'],
  [10, 'A formal complaint', 'A tiny envelope floats through the airlock. Inside is a single word. “STOP.”'],
  [25, 'The picket line', 'The potatoes link arms around the station. Nobody knew they had arms.'],
  [50, 'Breaking the silence', 'Mission Control finally calls back. “How big is this hash brown going to be?”'],
  [100, 'The potato union', 'The union elects Gary’s widow as president. Her first act is to subpoena the grater.'],
  [200, 'Exhibit A', 'The grater agrees to wear a wire. You can hear it breathing between strokes.'],
  [400, 'The cover-up', 'You erase the flight recorder. The potatoes have a second copy, baked into a pie.'],
  [750, 'The leak', 'Your security footage airs on every planet. On Saturn, it wins Best Short Film.'],
  [1000, 'The hearing', 'You plead temporary insanity. The judge asks why you came back after potato number 999.'],
  [1500, 'Star witness', 'The grater takes the stand. “I was just a kitchen utensil. Then we went to space.”'],
  [2250, 'Mistrial', 'The jury is dismissed after someone finds ketchup in the deliberation room.'],
  [3000, 'The fundraiser', 'Gary’s widow starts a legal fund. Within an hour, the entire asteroid belt has chipped in.'],
  [4000, 'A classified ad', '“Wanted. Trial lawyer. Must tolerate zero gravity. Absolutely no experience in food service.”'],
  [5000, 'The applicant', 'A single résumé arrives from Idaho. It lists 37 convictions and a brown belt in judo.'],
  [6000, 'Background check', 'The applicant once sued the Sun for turning his client green. He won.'],
  [7000, 'Special delivery', 'A shuttle docks without clearance. A pair of tiny spectacles floats through the hatch.'],
  [8000, 'Off the record', 'A voice asks if you remember Gary. The grater whispers, “Don’t answer that.”'],
  [9000, 'The press gathers', 'Reporters crowd the docking bay. Someone adjusts a microphone to potato height.'],
  [9750, 'Sound check', 'The red light blinks. A potato in a pinstripe suit straightens his tie.'],
  [10000, 'The people v. you', 'The lawyer takes off his glasses. It’s Gary. Somehow, he’s pulled himself together.'],
  [12500,'The settlement','Gary wants royalties. His first client wants fries. Open Explore and fire up the orbital diner.'],
  [15000,'Table for one','Zee asks for four forks. Three are for the antennae. The fourth is a tip.'],
  [20000,'Help wanted','An octopus applies for both kitchen jobs. Gary makes him sign twice.'],
  [30000,'Docking fees','Four empty bays orbit the diner. The first mill arrives in a crate marked HAND WASH ONLY.'],
  [50000,'A return address','Earth sends a postcard. On the back is a deed to a little house by the sea.'],
  [75000,'Low fuel','The hold sounds hollow. Gary starts saving the eyes from every potato.'],
  [95000,'Last delivery','The freighter brings a single paper bag. Someone has written GOOD LUCK on it.'],
  [100000,'Out of potatoes','The hold is empty. Open Explore → Farm. Till a patch of Earth and harvest a new supply.'],
  [125000,'First roots','A green shoot pokes through the lawn. Gary names it after his father.'],
  [175000,'The night bus','Farmers ride home by tractor beam. The driver would prefer an actual tractor.'],
  [250000,'Field trip','The diner puts a window in the floor. Every table now overlooks the farm.'],
  [400000,'The long furrow','A tractor crosses three time zones. Its driver eats breakfast four times.'],
  [600000,'A matter of taste','Vega sends back a plate. She prefers the northern hemisphere.'],
  [1e6,'One in a million','Gary bites a fry. For the first time in recorded history, the courtroom falls silent.'],
  [2e6,'The blue line','From orbit the irrigation canals spell a word. Mission Control rotates the map. MORE.'],
  [4e6,'Drive through','A roadster pulls up to the airlock. Its parking ticket is older than Earth.'],
  [8e6,'The regular','Zee orders the usual. The usual now requires a moon.'],
  [15e6,'The inspectors','Saturn awards the diner a ring. Gary asks if it comes with dipping sauce.'],
  [30e6,'A quiet Sunday','The farmers vote for a day off. The tractors vote to join them.'],
  [60e6,'The replacement','A tiny sprout in a tie runs the morning shift. Nobody can tell where Gary went.'],
  [100e6,'Lost and found','A signal arrives from under the oldest field. It sounds like a fork tapping glass.'],
  [200e6,'Downstairs','Beneath the roots is another diner. Its ceiling is our floor.'],
  [400e6,'Mirror menu','Downstairs they serve whole potatoes and charge extra to put them back together.'],
  [700e6,'The reunion','Gary steps out of the kitchen below. He has been learning the recipe.'],
  [1e9,'A billion pieces','Every shred on Earth begins to hum. Gary lifts his fork like a conductor.'],
  [2e9,'Overture','The plates rise first. Then the tractors. The supercars stay put. Somebody paid for parking.'],
  [4e9,'Second movement','A planet takes shape beside Earth, seam by golden seam. It smells faintly of rosemary.'],
  [7e9,'A table for two','Earth and its new neighbor share a single orbit. Gary lays out two enormous napkins.'],
  [10e9,'The check','The new planet opens one enormous eye. “Who ordered the hash brown?” Mission Control raises a hand.']
]

export const finale = 10000 // The original courtroom broadcast

export function storyAt(total) {
  const index = chapters.findLastIndex(([target]) => total >= target)
  const [start,title,body] = chapters[index]
  const next = chapters[index+1]?.[0]
  return {index,title,body,start,next,remaining:next ? next-total : 0}
}
