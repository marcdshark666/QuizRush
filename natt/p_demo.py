p='index.html'
s=open(p,encoding='utf8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("""  {question:"What writing material came from Nile Delta plants?",options:["A) Parchment","B) Vellum","C) Papyrus","D) Rice paper"],correct:2,explanation:"Papyrus was made from the pith of the papyrus plant"},
];""","""  {question:"What writing material came from Nile Delta plants?",options:["A) Parchment","B) Vellum","C) Papyrus","D) Rice paper"],correct:2,explanation:"Papyrus was made from the pith of the papyrus plant"},
];
// Sjukhusets demo: allmän, okontroversiell grundkunskap om kroppen och vården
// (lärobokfakta, inga doser, inga råd om behandling) — natt 2026-10-16.
const DEMO_QUESTIONS_SJUKHUS=[
  {question:"How many chambers does the human heart have?",options:["A) Two","B) Three","C) Four","D) Six"],correct:2,explanation:"Two atria and two ventricles"},
  {question:"Which blood cells carry oxygen around the body?",options:["A) White blood cells","B) Red blood cells","C) Platelets","D) Plasma cells"],correct:1,explanation:"Red blood cells (erythrocytes) carry oxygen bound to haemoglobin"},
  {question:"What does an ECG record?",options:["A) Brain waves","B) Lung volume","C) The heart's electrical activity","D) Blood sugar"],correct:2,explanation:"An electrocardiogram records the electrical activity of the heart"},
  {question:"Which organ produces insulin?",options:["A) Liver","B) Pancreas","C) Kidney","D) Spleen"],correct:1,explanation:"Insulin is made by the beta cells in the pancreas"},
  {question:"Which is the longest bone in the human body?",options:["A) Femur","B) Tibia","C) Humerus","D) Spine"],correct:0,explanation:"The femur (thigh bone) is the longest bone"},
  {question:"What is the emergency phone number in Sweden and across the EU?",options:["A) 911","B) 999","C) 112","D) 1177"],correct:2,explanation:"112 is the emergency number in Sweden and the EU; 1177 is Sweden's healthcare advice line"},
  {question:"Which gas do we breathe out as a waste product?",options:["A) Oxygen","B) Nitrogen","C) Carbon dioxide","D) Helium"],correct:2,explanation:"The body gets rid of carbon dioxide through the lungs"},
  {question:"Which part of the blood helps a wound to clot?",options:["A) Platelets","B) Red blood cells","C) Water","D) Antibodies"],correct:0,explanation:"Platelets (thrombocytes) help form a clot"},
  {question:"Which vitamin can the skin make with the help of sunlight?",options:["A) Vitamin A","B) Vitamin C","C) Vitamin D","D) Vitamin K"],correct:2,explanation:"UVB light lets the skin make vitamin D"},
  {question:"In Swedish hospitals, what is IVA?",options:["A) The pharmacy","B) The intensive care unit","C) The X-ray department","D) The canteen"],correct:1,explanation:"IVA = intensivvårdsavdelning, the intensive care unit"},
  {question:"Which organ filters the blood and makes urine?",options:["A) Kidneys","B) Lungs","C) Stomach","D) Heart"],correct:0,explanation:"The kidneys filter the blood and produce urine"},
  {question:"Washing or disinfecting your hands mainly helps to…",options:["A) Keep skin warm","B) Stop germs from spreading","C) Make nails grow","D) Lower body temperature"],correct:1,explanation:"Hand hygiene is one of the most effective ways to prevent infections spreading in care"},
];
function demoFragor(w){return w==='hospital'?DEMO_QUESTIONS_SJUKHUS:DEMO_QUESTIONS}""")
rep("""launchGame(DEMO_QUESTIONS)});""","""launchGame(demoFragor(selectedWorld))});""")
rep("""      launchGame(DEMO_QUESTIONS);
      if(dist&&curGame""","""      launchGame(demoFragor(w));
      if(dist&&curGame""")
rep("""<button class="big-btn secondary" id="demo-btn">🎮 PLAY JUNGLE DEMO</button>""","""<button class="big-btn secondary" id="demo-btn">🎮 PLAY DEMO — JUNGLE</button>""")
rep("""  if(lockMsg)lockMsg.style.display='none';
  selectedWorld=w;""","""  if(lockMsg)lockMsg.style.display='none';
  selectedWorld=w;
  const db=document.getElementById('demo-btn');if(db)db.textContent='🎮 PLAY DEMO — '+wd.name.toUpperCase();""")
open(p,'w',encoding='utf8',newline='').write(s)
print('ok')
