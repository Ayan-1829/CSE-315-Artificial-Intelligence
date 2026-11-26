ARTIFICIAL INTELLIGENCE (CSE 315): INTERACTIVE COURSE NOTES, VERSION 1
=====================================================================

Open index.html in any modern browser. No server or build step is needed.
Site address: https://ayan-1829.github.io/CSE-315-Artificial-Intelligence/

Folder layout
-------------
index.html            topic list (midterm and final syllabus)
topics/*.html         ten slide decks (arrow keys, F full screen, M slide list, pen button to draw)
practice.html         every practice problem with answers
reference.html        searchable cheat sheet (algorithms and formulas)
course.html           summary of the course outline with the lecture plan linked to the decks
css/style.css         all styling (colour tokens at the top; light and dark themes; AI widgets near the end)
js/demos-a.js         helpers, agents, graph search (BFS, DFS, IDS, UCS, greedy, A*), grid contours, 8-puzzle
js/demos-b.js         CSP backtracking with forward checking / AC-3 / MRV / LCV, hill climbing, annealing, GA, minimax, alpha-beta, tic-tac-toe
js/demos-c.js         probability, Bayes' rule, Bayesian networks, sampling, Markov chain, HMM, fuzzy inference, MDP, gridworld, Q-learning, TD, bandit, fairness
js/figs-ai.js         static figures (FIGS[id]) used by <figure class="fig" data-fig="id">
js/core.js, diagram.js, quiz.js, page.js, slides.js, annotate.js, art.js   helpers, SVG kit, quiz, mounting, slide engine, drawing layer, title art
js/analytics.js, js/course-events.js   shared cookieless analytics (project "CSE-315 Artificial Intelligence")

Topics
------
   1. Introduction and Intelligent Agents (midterm, Lectures 1–3, AIMA ch. 1–2, 45 slides)
   2. Uninformed Search (midterm, Lectures 4–5, AIMA 3.1–3.4, 47 slides)
   3. Informed Search (midterm, Lectures 6–8, AIMA 3.5–3.6, 41 slides)
   4. Constraint Satisfaction Problems (midterm, Lectures 9–11, AIMA ch. 6, 41 slides)
   5. Local Search (midterm, Lecture 12, AIMA 4.1, 34 slides)
   6. Adversarial Search (final, Lectures 13–14, AIMA ch. 5, 37 slides)
   7. Uncertainty and Probabilistic Reasoning (final, Lectures 15–17, AIMA ch. 13–15, 42 slides)
   8. Fuzzy Logic and Fuzzy Expert Systems (final, Lectures 18–19, AIMA 14.7; Negnevitsky ch. 4, 31 slides)
   9. Markov Decision Processes and Reinforcement Learning (final, Lectures 20–22, AIMA 17.1–17.3, ch. 21, 44 slides)
  10. AI Ethics, Responsible AI, XAI and Alignment (final, Lectures 23–24, AIMA 26.3, 30 slides)

Rebuilding
----------
cd ../_build && python3 build.py ../v1      (t1.py … t10.py hold the slide content, one file per topic)
Textbook: Russell & Norvig, Artificial Intelligence: A Modern Approach, 3rd edition (AIMA section numbers in the slides refer to it).
