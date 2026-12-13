# HIVE ASCENSION — Bible du jeu et des Archives de MNEMOSYNE

Révision de conception du 13 décembre 2026. Dépôt concerné : `darknigthmare/eager-curie`.

## 1. Origine et périmètre

L'idée fondatrice du 21 juillet 2026 est de vivre le cycle d'un xénomorphe, de l'œuf à la reine : survivre à chaque métamorphose puis commander une ruche en stratégie temps réel. L'intention visuelle initiale associait des décors 3D à des personnages 2D/2,5D, avec les références de présentation Don't Starve et Paper Mario.

Le présent dépôt a évolué vers des créatures 3D procédurales, des humains texturés et squelettés et une campagne originale. Son [README](../README.md) et son [catalogue de contenu](../src/content.js) constituent les références actuelles. La version historique autonome du [dépôt hive-ascension](https://github.com/darknigthmare/hive-ascension) conserve son propre périmètre ; les deux historiques ne sont pas fusionnés par cette bible.

Les fonctionnalités décrites ici sont documentées dans les sources lues. Leur présence ne signifie pas qu'une nouvelle campagne complète a été jouée pendant cette consolidation.

## 2. Promesse et piliers

**Commencer comme une forme vulnérable, apprendre à survivre et transformer une station hostile en organisme collectif.** Chaque stade change les objectifs et les possibilités du joueur tout en conservant la même histoire biologique.

- **Métamorphose signifiante :** œuf, parasite, juvénile, adulte et reine n'utilisent pas les mêmes solutions.
- **Continuité biologique :** origine, hôte, caste et progression restent liées.
- **Prédateur puis stratège :** l'échelle passe du refuge individuel à la survie de la ruche.
- **Capture et ressources :** éliminer tous les humains peut compromettre les besoins futurs de la colonie.
- **Monde réactif :** surveillance, confinement, purge et contre-attaque répondent à la progression.

Le catalogue distingue socle filmique, univers étendu compatible, adaptations originales et formes exclues de la campagne principale. Ces statuts restent visibles ; une référence dans Alien Base ne certifie pas la fidélité d'un asset ni la compatibilité d'une variante.

## 3. Cadre narratif

La station MNEMOSYNE, désignée LV-X91 dans le catalogue, se situe dans la ceinture extérieure du système Nysa. Cette raffinerie orbitale abrite un laboratoire clandestin. La campagne et ses personnages sont des créations du jeu.

Dans le prologue « La cargaison muette », le remorqueur ÉCHO-12 apporte un conteneur récupéré près d'une épave. Le Consortium IRISE falsifie le manifeste et place son contenu en incubation. Le point de vue passe ensuite à l'organisme.

| Acte du catalogue | Formes et enjeu | Objectif de conception |
| --- | --- | --- |
| Germination | Ovomorphe et Facehugger | Attirer un hôte et s'ouvrir au bon moment malgré les capteurs |
| Empreinte | Facehugger | Traverser le confinement et choisir un hôte viable |
| Naissance | Chestburster | Atteindre un refuge, se nourrir et muer avant la purge |
| Prédation | Adulte et spécialisations | Saboter, capturer et préparer une nursery |
| Ascension | Ruche et Reine | Défendre le réseau et répondre à la contre-attaque |

Le README annonce trois conclusions. Leur déclenchement et leur texte restent ceux du catalogue et du moteur ; cette bible ne crée pas une quatrième branche ni une nouvelle chronologie officielle.

## 4. Cycle biologique et actions

L'œuf doit commencer fermé et répondre à l'approche réelle d'un hôte. Le Facehugger se déplace jusqu'à sa cible, bondit et s'attache à un point facial. La gestation est interne : l'hôte reprend ses mouvements jusqu'à la maturation. Le juvénile cherche ensuite nourriture et refuge avant la mue.

Le catalogue fixe des invariants : une unité adulte ne naît pas directement d'une dépense de biomasse ; la reproduction passe par œuf, parasite, hôte organique et juvénile. Un synthétique n'est pas un hôte viable. Le sang acide peut menacer adversaires, ruche et station. Le Drone standard ne possède pas le projectile acide attribué au Spitter.

Ces règles doivent rester cohérentes entre cinématique, objectif, simulation et sauvegarde. Une animation visuellement plausible ne compense pas une transition de caste impossible ou un hôte perdu lors d'un rechargement.

## 5. Hôtes, castes et opposition

Le catalogue différencie des hôtes humains et un quadrupède de service. Leur choix oriente l'expérience ; il doit être annoncé par des indices et conservé dans la continuité biologique.

Le README cite notamment Drone, Runner, Warrior, Worker, Spitter, Praetorian et Reine, en plus des stades précoces. Les spécialisations doivent remplir des fonctions lisibles : mobilité, combat, construction, pression à distance ou protection. Les variantes particulières du catalogue ne deviennent pas toutes des castes universelles de l'espèce.

L'opposition comprend humains armés, synthétiques, exosquelettes et boss à phases. Leur rôle doit varier avec le stade du joueur : un obstacle mortel pour le juvénile peut devenir une cible tactique pour un adulte ou une menace collective pour la ruche.

## 6. Ruche et stratégie

La prise de territoire utilise biomasse, résine, nurseries et réseau de ruche. Le joueur doit arbitrer entre capture, défense et expansion. Les ordres sont décrits comme phéromonaux ou synaptiques par le catalogue.

La Reine interrompt la ponte lorsqu'elle quitte son ovipositeur pour combattre. Le passage à la stratégie ne doit donc pas supprimer la vulnérabilité de la reproduction. La perte d'une zone, d'un hôte ou d'un accès peut modifier le plan de la ruche.

Une situation stratégique doit donner des informations compréhensibles : territoires, unités, objectifs, ressources et menaces. Les conséquences doivent être visibles dans le monde et dans le journal d'objectifs, pas uniquement dans des jauges.

## 7. Monde, progression et rythme

Les niveaux industriels servent le cycle : laboratoire d'incubation, espaces de confinement, voies de fuite, échangeur-refuge et raffinage. Les accès doivent suivre le gabarit et les capacités de la forme jouée. Les objectifs mêlent perception, déplacement, discrétion, capture, sabotage et défense.

Le rythme alterne tension, apprentissage et montée en puissance. Un nouveau stade présente ses besoins et ses commandes sans retirer la compréhension du monde acquise auparavant. Les boss et la contre-attaque doivent utiliser cette progression au lieu d'imposer une mécanique sans préparation.

Les conclusions reconnaissent les choix de la ruche et l'état de la station. Leur validation demande une campagne suivie et des sauvegardes cohérentes ; un démarrage technique à chaque acte ne suffit pas à démontrer cette continuité.

## 8. Art, animation, audio et accessibilité

Le README actuel décrit des surfaces anatomiques continues, des matériaux PBR, des décors industriels et des effets spatialisés. Les profils Automatique, Équilibré, Élevé et Ultra ajustent le coût de rendu. Ils doivent préserver la lecture des silhouettes et des dangers.

Les animations de déplacement, attaque, attache, mue et reproduction doivent correspondre à l'état simulé. Les commandes clavier, clic et tactile poursuivent la même intention ; visions, Codex, pause et zoom restent accessibles.

Le contraste élevé, la réduction des mouvements et les réglages audio font partie du périmètre documenté. Un effet critique possède une forme lisible même avec le son coupé. Les assets originaux et leurs références suivent la politique déjà définie dans le catalogue.

## 9. Sauvegarde et ressources documentaires

La sauvegarde doit conserver acte, caste, hôte, objectifs et état utile de la ruche. Les changements de forme ne recréent pas silencieusement une nouvelle campagne. Les anciennes sauvegardes demandent une migration explicite lorsque leur structure évolue.

Les [Archives unifiées](ALIEN_BASE_SYNC.md) reposent sur une copie locale du référentiel partagé, sans accès GitHub privé pendant la partie. Les 494 références et les 29 notices d'œuvres annoncées dans le README sont des ressources documentaires, distinctes des acteurs effectivement jouables.

La branche de production et la branche principale ont eu des historiques divergents. Une évolution de code devra comparer leurs états avant de publier ; cet ajout documentaire ne déplace aucune production et ne résout pas artificiellement ces divergences.

## 10. Critères d'acceptation

1. Traverser les cinq actes avec une identité biologique et un hôte cohérents.
2. Vérifier les exclusions : synthétique non viable, pas d'adulte instantané, rôle des castes respecté.
3. Conserver objectifs et état après sauvegarde à chaque métamorphose.
4. Vérifier capture, reproduction, défense et décisions de fin dans la même campagne.
5. Tester les commandes et la lisibilité dans les profils graphiques documentés.

Les rapports de qualité existants restent les preuves de leurs propres contrôles. Cette révision ajoute une bible générale ; elle n'annonce ni nouveaux assets, ni correction de code, ni certification de fidélité 1:1.
