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
  [10000, 'The people v. you', 'The lawyer takes off his glasses. It’s Gary. Somehow, he’s pulled himself together.']
]

export const finale = chapters.at(-1)[0]

export function storyAt(total) {
  const index = chapters.findLastIndex(([target]) => total >= target)
  const [start,title,body] = chapters[index]
  const next = chapters[index+1]?.[0]
  return {index,title,body,start,next,remaining:next ? next-total : 0}
}
