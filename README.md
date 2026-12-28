# Live Edit

Filtres vidéo en direct pour iPhone, dans une page web, avec modes musique, gestes, pistolet et paroles. Les photos et les vidéos restent dans le téléphone. Seul le titre tapé dans la recherche de paroles est envoyé, à LRCLIB.

`ai-worker.js` analyse l'image (mains, visage, fond) à part de l'affichage, avec MediaPipe Tasks Vision 0.10.21 et ses modèles (`models/vision/`, Google, licence Apache 2.0), fournis sans modification. Les dossiers suivants ne servent que si le téléphone ne le permet pas.

`models/` contient MediaPipe Face Mesh, Selfie Segmentation et Hands (Google, licence Apache 2.0), fournis sans modification.
