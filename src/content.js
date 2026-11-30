/* global window */

(() => {
  "use strict";

  // ===========================================================================
  // [MÉTADONNÉES] Identité du catalogue et politique de cohérence
  // ===========================================================================

  const HIVE_CONTENT = {
    metadata: {
      schema: "hive-content-v1",
      version: "1.1.0",
      language: "fr-FR",
      updatedAt: "2026-11-01",
      projectTitle: "HIVE ASCENSION",
      campaignTitle: "Les Archives de MNEMOSYNE",
      location: {
        name: "Station MNEMOSYNE",
        designation: "LV-X91",
        region: "Ceinture extérieure du système Nysa",
        function: "Raffinerie orbitale et laboratoire de xénobiologie clandestin"
      },
      synopsis:
        "Sur LV-X91, la station MNEMOSYNE a réveillé un organisme saisi dans une épave. " +
        "Le joueur guide son cycle biologique, survit au confinement puis transforme la station en ruche.",
      contentRatingNotes: [
        "Horreur biologique stylisée",
        "Violence de science-fiction non réaliste",
        "Aucun texte, son, modèle ou visuel extrait d'une œuvre existante"
      ],
      assetPolicy: {
        textures: "Textures procédurales, photographiées ou génératives entièrement originales.",
        models: "Silhouettes et détails 3D originaux, sans reproduction exacte d'un modèle protégé.",
        audio: "Synthèse, enregistrements originaux ou bibliothèques disposant d'une licence compatible.",
        writing: "Personnages, station, journaux, dialogues et événements créés pour cette campagne.",
        forbidden: [
          "Extraction d'assets depuis un film, un jeu ou une bande dessinée",
          "Reproduction d'un logo de société fictive existante",
          "Citation de dialogue reconnaissable",
          "Utilisation d'un personnage historique de la franchise"
        ]
      },
      canonPolicy: {
        purpose:
          "Préserver les règles biologiques reconnaissables tout en gardant une histoire et des assets originaux.",
        levels: {
          filmCore: {
            id: "FILM_CORE",
            label: "Socle filmique",
            rule: "Cycle biologique, comportement prédateur, sang acide et fonction reproductrice de la Reine."
          },
          expandedCompatible: {
            id: "EXPANDED_COMPATIBLE",
            label: "Univers étendu compatible",
            rule:
              "Spécialisations de ruche utiles au gameplay, admises seulement lorsqu'elles ne contredisent pas le socle."
          },
          inspiredOriginal: {
            id: "INSPIRED_ORIGINAL",
            label: "Adaptation originale",
            rule:
              "Mécanique créée pour le jeu et signalée comme telle dans le codex ou les notes de laboratoire."
          },
          excludedFromCore: {
            id: "EXCLUDED_FROM_CORE",
            label: "Hors campagne principale",
            rule:
              "Hybrides uniques, crossovers et variantes incompatibles ne font pas partie de l'arbre principal."
          }
        },
        invariants: [
          "Une unité adulte ne naît jamais directement d'une dépense abstraite de biomasse.",
          "La production passe par un œuf, un parasite, un hôte organique et un juvénile.",
          "Un synthétique n'est pas un hôte viable.",
          "Le sang acide est dangereux pour les ennemis, la ruche et l'intégrité de la station.",
          "Le Drone standard ne possède pas de projectile acide ; cette fonction appartient au Spitter.",
          "La Reine doit interrompre la ponte lorsqu'elle quitte son ovipositeur pour combattre.",
          "Les ordres de ruche sont décrits comme phéromonaux ou synaptiques, jamais comme une possession magique.",
          "Les formes pathogènes et hybrides ne sont pas des castes naturelles de cette campagne."
        ]
      }
    },

    // =========================================================================
    // [NARRATION] Prologue, cinq actes et progression dramatique
    // =========================================================================

    narrative: {
      prologue: {
        id: "PROLOGUE",
        title: "La cargaison muette",
        summary:
          "Le remorqueur civil ÉCHO-12 livre à MNEMOSYNE un conteneur récupéré près d'une épave sans balise. " +
          "Le Consortium IRISE falsifie le manifeste et place l'objet en incubation.",
        openingBeats: [
          "Vue extérieure de LV-X91 et de la raffinerie MNEMOSYNE en rotation lente.",
          "Transmission incomplète du remorqueur ÉCHO-12, coupée avant l'identification de la cargaison.",
          "Inspection robotisée d'un œuf fermé dans une chambre froide.",
          "Ordre de réveil envoyé par la directrice de quarantaine malgré les réserves de l'équipe.",
          "Passage au point de vue sensoriel de l'Ovomorphe."
        ],
        missionIds: ["P_M01"]
      },
      acts: [
        {
          id: "ACT_1",
          index: 1,
          title: "Germination",
          playableForms: ["ovomorphe", "facehugger"],
          dramaticQuestion: "L'organisme peut-il attirer un hôte avant que le laboratoire ne le stérilise ?",
          summary:
            "Le joueur réveille l'Ovomorphe, trompe les capteurs thermiques et libère le Facehugger au moment opportun.",
          missionIds: ["A1_M01", "A1_M02"]
        },
        {
          id: "ACT_2",
          index: 2,
          title: "Empreinte",
          playableForms: ["facehugger"],
          dramaticQuestion: "Quel hôte donnera à la future créature les meilleures chances de survie ?",
          summary:
            "Le parasite traverse les laboratoires pendant le verrouillage et choisit entre un humain agile, " +
            "un humain protégé ou un animal de service quadrupède.",
          missionIds: ["A2_M01", "A2_M02"]
        },
        {
          id: "ACT_3",
          index: 3,
          title: "Naissance",
          playableForms: ["chestburster"],
          dramaticQuestion: "Le juvénile atteindra-il un refuge avant la purge thermique ?",
          summary:
            "Après l'émergence, le Chestburster fuit une équipe de confinement, accumule de la matière " +
            "et mue dans un échangeur abandonné.",
          missionIds: ["A3_M01", "A3_M02"]
        },
        {
          id: "ACT_4",
          index: 4,
          title: "Prédation",
          playableForms: ["drone", "runner", "warrior", "spitter"],
          dramaticQuestion: "La créature peut-elle créer une nursery sans exterminer tous ses futurs hôtes ?",
          summary:
            "L'adulte sabote le réseau de surveillance, apprend à capturer plutôt qu'à tuer et prépare " +
            "une chambre d'incubation dans les niveaux de raffinage.",
          missionIds: ["A4_M01", "A4_M02", "A4_M03"]
        },
        {
          id: "ACT_5",
          index: 5,
          title: "Ascension",
          playableForms: ["worker", "warrior", "spitter", "praetorian", "queen"],
          dramaticQuestion: "La ruche contrôlera-t-elle MNEMOSYNE avant l'autodestruction ou l'évacuation humaine ?",
          summary:
            "Le réseau synaptique se développe, une lignée royale naît et la contre-offensive du Consortium " +
            "force la Reine à choisir entre territoire, propagation et destruction.",
          missionIds: ["A5_M01", "A5_M02", "A5_M03"]
        }
      ],
      recurringThemes: [
        "Le coût de la curiosité scientifique sans limite",
        "La mémoire institutionnelle effacée pour protéger un profit",
        "Le conflit entre tuer une menace et préserver un hôte",
        "L'opposition entre contrôle technologique et adaptation biologique",
        "La transformation progressive d'un lieu industriel en organisme collectif"
      ]
    },

    // =========================================================================
    // [MISSIONS] Objectifs jouables et déclencheurs d'intégration
    // =========================================================================

    missions: {
      P_M01: {
        id: "P_M01",
        actId: "PROLOGUE",
        title: "Objet sans manifeste",
        description: "Découvrir la livraison clandestine et les raisons du réveil biologique.",
        playableCaste: null,
        objectives: [
          {
            id: "watch_arrival",
            eventId: "prologue.arrival.complete",
            type: "primary",
            label: "Observer l'amarrage d'ÉCHO-12",
            required: true
          },
          {
            id: "hear_order",
            eventId: "prologue.awakening_order.complete",
            type: "primary",
            label: "Recevoir l'ordre d'incubation",
            required: true
          }
        ],
        failureConditions: [],
        rewards: {
          codexEntries: ["codex_mnemosyne", "codex_irise"],
          journalIds: ["journal_01"]
        }
      },
      A1_M01: {
        id: "A1_M01",
        actId: "ACT_1",
        title: "Sous la coquille",
        description: "Lire les stimuli autour de l'Ovomorphe sans déclencher la stérilisation.",
        playableCaste: "ovomorphe",
        objectives: [
          {
            id: "scan_room",
            eventId: "egg.senses.calibrated",
            type: "primary",
            label: "Identifier trois sources de chaleur",
            target: 3,
            required: true
          },
          {
            id: "mislead_sensor",
            eventId: "egg.sensor.misled",
            type: "primary",
            label: "Détourner le capteur de quarantaine",
            required: true
          },
          {
            id: "keep_shell_closed",
            eventId: "egg.premature_opening.avoided",
            type: "secondary",
            label: "Ne pas s'ouvrir pendant le premier scan",
            required: false
          }
        ],
        failureConditions: ["Stérilisation thermique de l'Ovomorphe"],
        rewards: {
          codexEntries: ["codex_ovomorphe", "codex_sens_biologique"],
          journalIds: ["journal_02"]
        }
      },
      A1_M02: {
        id: "A1_M02",
        actId: "ACT_1",
        title: "Fenêtre d'éclosion",
        description: "Attirer un organisme viable puis ouvrir les pétales hors du cône des caméras.",
        playableCaste: "ovomorphe",
        objectives: [
          {
            id: "create_stimulus",
            eventId: "egg.stimulus.emitted",
            type: "primary",
            label: "Émettre un signal biologique de proximité",
            required: true
          },
          {
            id: "wait_camera",
            eventId: "egg.camera.blind_window",
            type: "primary",
            label: "Attendre l'angle mort de la caméra",
            required: true
          },
          {
            id: "release_facehugger",
            eventId: "egg.facehugger.released",
            type: "primary",
            label: "Libérer le Facehugger",
            required: true
          }
        ],
        failureConditions: ["Ouverture sans hôte à portée", "Destruction du parasite avant sa sortie"],
        rewards: {
          unlockCastes: ["facehugger"],
          codexEntries: ["codex_facehugger"]
        }
      },
      A2_M01: {
        id: "A2_M01",
        actId: "ACT_2",
        title: "Le sol et les conduits",
        description: "Quitter l'incubateur et atteindre le secteur médical sans être capturé.",
        playableCaste: "facehugger",
        objectives: [
          {
            id: "leave_incubator",
            eventId: "facehugger.incubator.exited",
            type: "primary",
            label: "Franchir le sas d'incubation",
            required: true
          },
          {
            id: "cross_vents",
            eventId: "facehugger.vent_route.complete",
            type: "primary",
            label: "Traverser deux conduits techniques",
            target: 2,
            required: true
          },
          {
            id: "avoid_light",
            eventId: "facehugger.searchlight.avoided",
            type: "secondary",
            label: "Ne jamais rester dans un faisceau plus de deux secondes",
            required: false
          }
        ],
        failureConditions: ["Parasite immobilisé par une perche de contention", "Exposition prolongée au feu"],
        rewards: {
          codexEntries: ["codex_confinement"],
          journalIds: ["journal_03"]
        }
      },
      A2_M02: {
        id: "A2_M02",
        actId: "ACT_2",
        title: "Choix de l'hôte",
        description: "Évaluer les organismes disponibles, vaincre leur défense puis implanter l'embryon.",
        playableCaste: "facehugger",
        objectives: [
          {
            id: "evaluate_hosts",
            eventId: "facehugger.hosts.scanned",
            type: "primary",
            label: "Évaluer trois hôtes potentiels",
            target: 3,
            required: true
          },
          {
            id: "grapple_host",
            eventId: "facehugger.grapple.success",
            type: "primary",
            label: "Réussir l'agrippement",
            required: true
          },
          {
            id: "complete_implantation",
            eventId: "facehugger.implantation.complete",
            type: "primary",
            label: "Maintenir l'hôte jusqu'à la fin de l'implantation",
            required: true
          }
        ],
        branchOutcomes: {
          agileHuman: "drone",
          armoredHuman: "warrior",
          quadrupedAnimal: "runner"
        },
        failureConditions: ["Parasite arraché avant la fin de l'implantation", "Hôte tué pendant la lutte"],
        rewards: {
          unlockCastes: ["chestburster"],
          codexEntries: ["codex_empreinte_hote"],
          journalIds: ["journal_04"]
        }
      },
      A3_M01: {
        id: "A3_M01",
        actId: "ACT_3",
        title: "Premier souffle",
        description: "Choisir une sortie sûre, émerger et disparaître avant l'arrivée du confinement.",
        playableCaste: "chestburster",
        objectives: [
          {
            id: "choose_exit",
            eventId: "chestburster.exit.selected",
            type: "primary",
            label: "Repérer le chemin présentant le moins de résistance",
            required: true
          },
          {
            id: "erupt",
            eventId: "chestburster.eruption.complete",
            type: "primary",
            label: "Émerger de l'hôte",
            required: true
          },
          {
            id: "reach_cover",
            eventId: "chestburster.cover.reached",
            type: "primary",
            label: "Atteindre un abri en moins de vingt secondes",
            timeLimitSeconds: 20,
            required: true
          }
        ],
        failureConditions: ["Juvénile neutralisé avant d'atteindre un abri"],
        rewards: {
          codexEntries: ["codex_chestburster", "codex_sang_acide"]
        }
      },
      A3_M02: {
        id: "A3_M02",
        actId: "ACT_3",
        title: "Mue froide",
        description: "Accumuler assez de matière et préparer une chrysalide dans un échangeur condamné.",
        playableCaste: "chestburster",
        objectives: [
          {
            id: "collect_biomass",
            eventId: "chestburster.biomass.collected",
            type: "primary",
            label: "Récupérer quatre unités de matière organique",
            target: 4,
            required: true
          },
          {
            id: "find_heat_exchanger",
            eventId: "chestburster.molt_site.reached",
            type: "primary",
            label: "Trouver l'échangeur hors service",
            required: true
          },
          {
            id: "complete_molt",
            eventId: "chestburster.molt.complete",
            type: "primary",
            label: "Achever la mue sans être découvert",
            required: true
          }
        ],
        failureConditions: ["Purge thermique du refuge", "Découverte de la chrysalide"],
        rewards: {
          unlockFromBranch: true,
          codexEntries: ["codex_mue", "codex_drone", "codex_runner", "codex_warrior"],
          journalIds: ["journal_05"]
        }
      },
      A4_M01: {
        id: "A4_M01",
        actId: "ACT_4",
        title: "Angle mort",
        description: "Tester les défenses de MNEMOSYNE et couper son réseau de détection.",
        playableCaste: "adult_branch",
        objectives: [
          {
            id: "study_patrol",
            eventId: "adult.patrol.pattern.learned",
            type: "primary",
            label: "Observer deux cycles de patrouille",
            target: 2,
            required: true
          },
          {
            id: "disable_relays",
            eventId: "adult.security_relay.disabled",
            type: "primary",
            label: "Neutraliser trois relais sans déclencher l'alarme maximale",
            target: 3,
            required: true
          },
          {
            id: "no_acid_breach",
            eventId: "adult.hull_breach.avoided",
            type: "secondary",
            label: "Éviter toute brèche causée par le sang acide",
            required: false
          }
        ],
        failureConditions: ["Capture vivante de l'adulte", "Décompression du secteur"],
        rewards: {
          codexEntries: ["codex_reseau_securite"],
          journalIds: ["journal_06"]
        }
      },
      A4_M02: {
        id: "A4_M02",
        actId: "ACT_4",
        title: "Chasser sans tuer",
        description: "Neutraliser les gardes tout en conservant assez d'organismes pour la nursery.",
        playableCaste: "adult_branch",
        objectives: [
          {
            id: "incapacitate_targets",
            eventId: "adult.target.incapacitated",
            type: "primary",
            label: "Neutraliser quatre menaces",
            target: 4,
            required: true
          },
          {
            id: "preserve_hosts",
            eventId: "adult.host.preserved",
            type: "primary",
            label: "Préserver au moins trois hôtes organiques",
            target: 3,
            required: true
          },
          {
            id: "perform_ceiling_ambush",
            eventId: "adult.ceiling_ambush.success",
            type: "secondary",
            label: "Réussir une embuscade depuis le plafond",
            required: false
          }
        ],
        failureConditions: ["Moins de deux hôtes encore viables"],
        rewards: {
          unlockCastes: ["spitter"],
          codexEntries: ["codex_nursery", "codex_spitter"]
        }
      },
      A4_M03: {
        id: "A4_M03",
        actId: "ACT_4",
        title: "La nursery",
        description: "Transformer les niveaux de raffinage en site d'incubation défendable.",
        playableCaste: "adult_branch",
        objectives: [
          {
            id: "weave_first_resin",
            eventId: "hive.resin.first_patch",
            type: "primary",
            label: "Tisser les premiers ancrages de résine",
            required: true
          },
          {
            id: "cocoon_hosts",
            eventId: "hive.host.cocooned",
            type: "primary",
            label: "Coconner trois hôtes viables",
            target: 3,
            required: true
          },
          {
            id: "defend_nursery",
            eventId: "hive.nursery.wave_defeated",
            type: "primary",
            label: "Repousser l'équipe de récupération",
            required: true
          }
        ],
        failureConditions: ["Tous les hôtes de la nursery tués", "Cœur de résine détruit"],
        rewards: {
          unlockCastes: ["worker"],
          codexEntries: ["codex_worker", "codex_economie_ruche"],
          journalIds: ["journal_07"]
        }
      },
      A5_M01: {
        id: "A5_M01",
        actId: "ACT_5",
        title: "Lignée royale",
        description: "Achever un cycle royal au lieu de faire apparaître une Reine par une dépense de biomasse.",
        playableCaste: "queen",
        objectives: [
          {
            id: "secure_royal_host",
            eventId: "hive.royal_host.secured",
            type: "primary",
            label: "Sécuriser l'hôte royal",
            required: true
          },
          {
            id: "protect_royal_molt",
            eventId: "hive.royal_molt.defended",
            type: "primary",
            label: "Protéger la mue royale pendant la contre-attaque",
            required: true
          },
          {
            id: "awaken_queen",
            eventId: "hive.queen.awakened",
            type: "primary",
            label: "Éveiller la Reine",
            required: true
          }
        ],
        failureConditions: ["Hôte royal détruit", "Praetorian neutralisé avant l'éveil"],
        rewards: {
          unlockCastes: ["praetorian", "queen"],
          codexEntries: ["codex_praetorian", "codex_queen"],
          journalIds: ["journal_08"]
        }
      },
      A5_M02: {
        id: "A5_M02",
        actId: "ACT_5",
        title: "Mémoire contre instinct",
        description: "Étendre la ruche pendant que PALIMPSESTE transforme la station en piège.",
        playableCaste: "queen",
        objectives: [
          {
            id: "infest_sectors",
            eventId: "hive.sector.infested",
            type: "primary",
            label: "Infester quatre secteurs stratégiques",
            target: 4,
            required: true
          },
          {
            id: "disable_purge",
            eventId: "hive.purge.disabled",
            type: "primary",
            label: "Désactiver les vannes de purge",
            required: true
          },
          {
            id: "preserve_queen",
            eventId: "hive.queen.above_half_health",
            type: "secondary",
            label: "Maintenir l'intégrité de la Reine au-dessus de cinquante pour cent",
            required: false
          }
        ],
        failureConditions: ["Mort de la Reine", "Destruction de toutes les nurseries"],
        rewards: {
          codexEntries: ["codex_palimpseste"],
          bossUnlocks: ["BRIAREOS_7", "MANTIS_4"]
        }
      },
      A5_M03: {
        id: "A5_M03",
        actId: "ACT_5",
        title: "Ce que retiendra MNEMOSYNE",
        description: "Vaincre la dernière force de confinement puis choisir le destin de la ruche.",
        playableCaste: "queen",
        objectives: [
          {
            id: "defeat_briareos",
            eventId: "boss.briareos.defeated",
            type: "primary",
            label: "Détruire le synthétique de siège BRIAREOS-7",
            required: true
          },
          {
            id: "defeat_exosuit",
            eventId: "boss.mantis.defeated",
            type: "primary",
            label: "Neutraliser MANTIS-4",
            required: true
          },
          {
            id: "break_ai_control",
            eventId: "boss.palimpseste.control_broken",
            type: "primary",
            label: "Briser le contrôle de PALIMPSESTE",
            required: true
          },
          {
            id: "choose_ending",
            eventId: "campaign.ending.selected",
            type: "primary",
            label: "Choisir le destin de la colonie",
            required: true
          }
        ],
        failureConditions: ["Mort de la Reine sans embryon royal de secours"],
        rewards: {
          endings: ["ENDING_DOMINION", "ENDING_EXODUS", "ENDING_ASHES"],
          codexEntries: ["codex_archives_complete"]
        }
      }
    },

    // =========================================================================
    // [CASTES] Rôles, actions, forces, faiblesses et statut lore
    // =========================================================================

    castes: {
      ovomorphe: {
        id: "ovomorphe",
        name: "Ovomorphe",
        priority: "P0",
        loreStatus: "FILM_CORE",
        role: "Incubateur sensible et piège biologique",
        evolutionFrom: ["queen_egg_laying"],
        evolvesTo: ["facehugger"],
        profile: { mobility: 0, stealth: 5, resilience: 2, control: 1, support: 1, range: 1 },
        actions: [
          {
            id: "sense_heat",
            name: "Lecture thermique",
            type: "sense",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "Représente les gradients thermiques proches ; une machine chaude n'est pas pour autant un hôte viable."
          },
          {
            id: "sense_vibration",
            name: "Lecture vibratoire",
            type: "sense",
            description: "Distingue pas, chariots et chocs pour anticiper une présence."
          },
          {
            id: "biological_pulse",
            name: "Impulsion biologique",
            type: "lure",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "Produit un stimulus discret qui attire un sujet curieux vers l'incubateur."
          },
          {
            id: "open_petals",
            name: "Ouverture des pétales",
            type: "transform",
            description: "Écarte les quatre lobes sans téléporter le parasite : le bond est préparé dans l'œuf puis déclenché vers un accès dégagé."
          }
        ],
        strengths: ["Dormance prolongée", "Perception de stimuli proches", "Très difficile à remarquer avant l'ouverture"],
        weaknesses: ["Immobile", "Vulnérable au feu et à la stérilisation", "Une ouverture prématurée condamne le cycle"],
        counters: ["Scanner thermique", "Purge thermique", "Bras robotisé"]
      },
      facehugger: {
        id: "facehugger",
        name: "Facehugger",
        priority: "P0",
        loreStatus: "FILM_CORE",
        role: "Parasite mobile chargé de l'implantation",
        evolutionFrom: ["ovomorphe"],
        evolvesTo: ["chestburster"],
        profile: { mobility: 5, stealth: 4, resilience: 1, control: 3, support: 0, range: 1 },
        actions: [
          {
            id: "skitter",
            name: "Course rasante",
            type: "movement",
            description: "Accélère sous le mobilier et réduit la précision des attaques ennemies."
          },
          {
            id: "surface_cling",
            name: "Adhérence",
            type: "movement",
            description: "Permet de grimper aux murs, plafonds et conduits étroits."
          },
          {
            id: "face_grapple",
            name: "Bond facial",
            type: "attack",
            description: "Bondit vers le visage ; déclenche une lutte au lieu d'une implantation instantanée."
          },
          {
            id: "final_embrace",
            name: "Étreinte finale",
            type: "channel",
            description: "Maintient l'hôte avec les huit doigts et la queue. Après l'implantation vient le détachement, puis la mort du parasite."
          }
        ],
        strengths: ["Extrêmement rapide", "Petite cible", "Ignore une grande partie de l'armure corporelle"],
        weaknesses: ["Très fragile", "Portée de bond courte", "Masques étanches et feu efficaces"],
        counters: ["Perche de contention", "Combinaison faciale étanche", "Incinérateur"]
      },
      chestburster: {
        id: "chestburster",
        name: "Chestburster",
        priority: "P0",
        loreStatus: "FILM_CORE",
        role: "Juvénile de fuite et de croissance",
        evolutionFrom: ["facehugger_implantation"],
        evolvesTo: ["drone", "runner", "warrior"],
        profile: { mobility: 4, stealth: 5, resilience: 1, control: 0, support: 0, range: 0 },
        actions: [
          {
            id: "choose_eruption_path",
            name: "Chemin d'émergence",
            type: "sense",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "La vue intérieure traduit pression et rythme de l'hôte ; elle sert à préparer l'émergence, pas à voir au travers de la station."
          },
          {
            id: "erupt",
            name: "Émergence",
            type: "transform",
            description: "Quitte l'hôte et déclenche immédiatement une phase de fuite."
          },
          {
            id: "dart_to_cover",
            name: "Ruée vers l'ombre",
            type: "movement",
            description: "Fournit une accélération courte vers une cache détectée."
          },
          {
            id: "weave_molt_cocoon",
            name: "Chrysalide de mue",
            type: "transform",
            description: "Une membrane humide, tendue et nervurée enveloppe la mue. L'adulte la distend, la fend puis dégage son corps avant de reprendre le contrôle."
          }
        ],
        strengths: ["Très discret", "Accélération élevée", "Peut emprunter les plus petits conduits"],
        weaknesses: ["Ne doit pas combattre frontalement", "Aucune armure", "Mue immobile et détectable"],
        counters: ["Détecteur de mouvement proche", "Gaz de purge", "Unité de nettoyage thermique"]
      },
      drone: {
        id: "drone",
        name: "Drone",
        priority: "P0",
        loreStatus: "FILM_CORE",
        role: "Prédateur furtif et ravisseur d'hôtes",
        evolutionFrom: ["chestburster_human_agile"],
        evolvesTo: ["worker", "warrior", "praetorian"],
        profile: { mobility: 4, stealth: 5, resilience: 3, control: 3, support: 2, range: 0 },
        actions: [
          {
            id: "vent_stalk",
            name: "Traque en conduit",
            type: "movement",
            description: "Entre dans un réseau de ventilation et ressort depuis une grille choisie."
          },
          {
            id: "deadly_grab",
            name: "Saisie prédatrice",
            type: "control",
            description: "Immobilise puis permet de traîner un organisme vivant vers la nursery."
          },
          {
            id: "tail_spike",
            name: "Dard caudal",
            type: "attack",
            description: "Attaque perforante à courte portée, efficace contre une cible isolée."
          },
          {
            id: "inner_jaw",
            name: "Mâchoire interne",
            type: "finisher",
            description: "Exécution risquée ; tue la cible et la rend inutilisable comme hôte."
          },
          {
            id: "resin_cocoon",
            name: "Cocon de résine",
            type: "support",
            description: "Fixe un organisme neutralisé à une paroi de nursery."
          }
        ],
        strengths: ["Excellente furtivité", "Mobilité verticale", "Capture et transport d'hôtes"],
        weaknesses: ["Moins efficace sous feu soutenu", "Pas d'attaque à distance", "Perd de la valeur s'il tue tous les hôtes"],
        counters: ["Smartgun", "Flamme persistante", "Tourelle couvrant un conduit"]
      },
      runner: {
        id: "runner",
        name: "Runner",
        priority: "P1",
        loreStatus: "FILM_CORE",
        role: "Chasseur quadrupède de poursuite",
        evolutionFrom: ["chestburster_quadruped_host"],
        evolvesTo: ["praetorian"],
        profile: { mobility: 5, stealth: 3, resilience: 2, control: 2, support: 0, range: 0 },
        actions: [
          {
            id: "wall_sprint",
            name: "Sprint de surface",
            type: "movement",
            description: "Maintient sa vitesse sur murs et rampes pendant une courte durée."
          },
          {
            id: "pounce",
            name: "Pounce",
            type: "attack",
            description: "Renverse une cible après une course suffisamment longue."
          },
          {
            id: "scent_lock",
            name: "Verrou olfactif",
            type: "sense",
            description: "Marque la piste récente d'un organisme blessé ou paniqué."
          },
          {
            id: "low_profile_dodge",
            name: "Esquive rasante",
            type: "defense",
            description: "Change brutalement d'axe et passe sous un tir balayant."
          }
        ],
        strengths: ["Vitesse maximale", "Poursuite en terrain ouvert", "Silhouette basse"],
        weaknesses: ["Faible sous tir de suppression", "Capture d'hôte moins précise", "Peu utile à la construction"],
        counters: ["Mine de proximité", "Porte coupe-feu", "Tir gyrostabilisé"]
      },
      warrior: {
        id: "warrior",
        name: "Warrior",
        priority: "P0",
        loreStatus: "EXPANDED_COMPATIBLE",
        loreNote:
          "La silhouette d'assaut est cohérente avec le socle ; sa place exacte dans une chaîne de mue reste une adaptation.",
        role: "Soldat de ruche et briseur de ligne",
        evolutionFrom: ["chestburster_armored_human", "drone_specialization"],
        evolvesTo: ["praetorian"],
        profile: { mobility: 3, stealth: 2, resilience: 4, control: 2, support: 2, range: 0 },
        actions: [
          {
            id: "breach",
            name: "Brèche",
            type: "attack",
            description: "Endommage portes, barricades et blindages légers."
          },
          {
            id: "hive_guard",
            name: "Garde de la ruche",
            type: "stance",
            description: "Réduit les dégâts reçus près d'un œuf, d'un Worker ou de la Reine."
          },
          {
            id: "swarm_rush",
            name: "Ruée coordonnée",
            type: "command",
            description: "Synchronise une charge avec les Warriors proches."
          },
          {
            id: "armored_headbutt",
            name: "Heurt de carapace",
            type: "control",
            description: "Interrompt un artilleur ou repousse un ennemi hors de sa couverture."
          }
        ],
        strengths: ["Carapace renforcée", "Assaut en groupe", "Défense des objectifs"],
        weaknesses: ["Discret seulement avant le combat", "Lent dans les petits conduits", "Aucun projectile"],
        counters: ["Tir croisé", "Exosquelette", "Piège électrique"]
      },
      worker: {
        id: "worker",
        name: "Worker",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        role: "Constructeur, logisticien et soigneur de la ruche",
        evolutionFrom: ["drone_specialization"],
        evolvesTo: [],
        profile: { mobility: 2, stealth: 3, resilience: 2, control: 1, support: 5, range: 0 },
        actions: [
          {
            id: "weave_resin",
            name: "Tissage de résine",
            type: "build",
            description: "Crée une paroi, ralentit les intrus et étend la zone de ruche."
          },
          {
            id: "repair_hive",
            name: "Réparation organique",
            type: "support",
            description: "Restaure progressivement un cœur de résine ou un ovipositeur endommagé."
          },
          {
            id: "carry_egg",
            name: "Transport d'œuf",
            type: "logistics",
            description: "Déplace un œuf vers un hôte ou hors d'une zone menacée."
          },
          {
            id: "tend_cocoon",
            name: "Entretien de cocon",
            type: "support",
            description: "Stabilise un hôte et accélère la disponibilité de l'incubation."
          }
        ],
        strengths: ["Économie de ruche", "Fortification", "Maintenance des objectifs biologiques"],
        weaknesses: ["Très faible seul", "Lent", "Doit être escorté"],
        counters: ["Raid rapide", "Feu", "Destruction à distance des structures"]
      },
      spitter: {
        id: "spitter",
        name: "Spitter",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        role: "Appui corrosif et contrôle de zone",
        evolutionFrom: ["drone_specialization"],
        evolvesTo: [],
        profile: { mobility: 3, stealth: 2, resilience: 2, control: 4, support: 2, range: 5 },
        actions: [
          {
            id: "acid_spit",
            name: "Crachat acide",
            type: "attack",
            description: "Projette une salve corrosive précise sur une cible moyenne distance."
          },
          {
            id: "corrosive_pool",
            name: "Flaque corrosive",
            type: "area",
            description: "Crée une zone temporaire qui endommage armure et mécanique."
          },
          {
            id: "acid_mark",
            name: "Marquage dissolvant",
            type: "debuff",
            description: "Fragilise une porte ou un boss pour les attaques de mêlée."
          },
          {
            id: "retreat_spit",
            name: "Jet de retraite",
            type: "defense",
            description: "Dépose une ligne acide courte en reculant."
          }
        ],
        strengths: ["Seule caste principale à distance", "Détruit l'armure", "Sépare les groupes"],
        weaknesses: ["Réserve acide limitée", "Fragile au corps à corps", "Peut perforer accidentellement la coque"],
        counters: ["Bouclier thermique", "Rush de mêlée", "Ventilation des vapeurs"]
      },
      praetorian: {
        id: "praetorian",
        name: "Praetorian",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        role: "Garde royal et relais de commandement",
        evolutionFrom: ["warrior_royal_molt", "drone_royal_molt"],
        evolvesTo: ["queen_optional_succession"],
        profile: { mobility: 3, stealth: 1, resilience: 5, control: 4, support: 4, range: 0 },
        actions: [
          {
            id: "royal_charge",
            name: "Charge royale",
            type: "attack",
            description: "Charge frontale qui renverse les lignes et endommage les exosquelettes."
          },
          {
            id: "crest_guard",
            name: "Garde de crête",
            type: "defense",
            description: "Oriente la carapace frontale pour protéger la caste royale derrière lui."
          },
          {
            id: "rally_scream",
            name: "Cri de ralliement",
            type: "command",
            description: "Augmente brièvement vitesse et ténacité des unités proches."
          },
          {
            id: "royal_intercept",
            name: "Interception",
            type: "reaction",
            description: "S'interpose lorsqu'une attaque lourde cible la Reine."
          }
        ],
        strengths: ["Armure frontale exceptionnelle", "Commandement local", "Protection de la Reine"],
        weaknesses: ["Grande cible", "Flancs exposés pendant une charge", "Coût biologique élevé"],
        counters: ["Attaque de flanc", "Piège hydraulique", "Feu concentré sur les articulations"]
      },
      queen: {
        id: "queen",
        name: "Reine",
        priority: "P0",
        loreStatus: "FILM_CORE",
        role: "Cœur reproducteur et commandement stratégique",
        evolutionFrom: ["royal_embryo", "praetorian_optional_succession"],
        evolvesTo: ["ovomorphe"],
        profile: { mobility: 2, stealth: 0, resilience: 5, control: 5, support: 5, range: 1 },
        actions: [
          {
            id: "lay_egg",
            name: "Ponte",
            type: "production",
            description: "Transforme les réserves organiques en Ovomorphe ; nécessite un ovipositeur fonctionnel."
          },
          {
            id: "synaptic_command",
            name: "Directive synaptique",
            type: "command",
            description: "Place un ordre phéromonal de chasse, capture, défense ou infestation."
          },
          {
            id: "royal_call",
            name: "Appel royal",
            type: "command",
            description: "Rappelle les gardes proches et réveille les œufs menacés."
          },
          {
            id: "detach_ovipositor",
            name: "Détachement des ancrages",
            type: "transform",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "Rend la Reine mobile et suspend la ponte. Le détachement réversible des ancrages est une adaptation de jeu ; il ne représente pas un ovipositeur sectionné qui se reconnecte."
          },
          {
            id: "royal_rend",
            name: "Déchirement royal",
            type: "attack",
            description: "Combo de bras, griffes et queue contre une cible lourde."
          }
        ],
        strengths: ["Production d'œufs", "Commandement global", "Puissance de boss lorsqu'elle est mobile"],
        weaknesses: ["Ovipositeur immobile", "Perte catastrophique pour la colonie", "Grande cible"],
        counters: ["Exosquelette industriel", "Autodestruction", "Attaque coordonnée sur l'ovipositeur"]
      },
      royal_facehugger: {
        id: "royal_facehugger",
        name: "Superfacehugger Royal",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        loreNote: "Variante royale de référence ; armure balistique, double implantation et infusion sont des adaptations, pas des propriétés universelles établies.",
        role: "Parasite spécialisé transportant la lignée royale",
        evolutionFrom: ["queen_ovipositor_royal_cycle"],
        evolvesTo: ["queenburster", "praetorian"],
        evolutionCondition: "Ponte spécialisée d'une Reine mature ou infusion de Gelée Royale.",
        profile: { mobility: 5, stealth: 3, resilience: 3, control: 5, support: 2, range: 2 },
        actions: [
          {
            id: "armored_skitter",
            name: "Course blindée",
            type: "movement",
            description: "Plaques dorsales épaissies absorbant les tirs de petit calibre."
          },
          {
            id: "webbed_strangle",
            name: "Étreinte palmée",
            type: "attack",
            description: "Doigts palmés et queue renforcée empêchant tout retrait chirurgical."
          },
          {
            id: "royal_implantation",
            name: "Implantation royale double",
            type: "channel",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "Implante la lignée royale ; le second embryon de garde appartient à l'adaptation de cette campagne."
          }
        ],
        strengths: ["Résistance balistique accrue", "Implantation irréversible", "Fonde une nouvelle dynastie"],
        weaknesses: ["Plus grand et visible", "Très rare"],
        counters: ["Lance-flammes lourd", "Cryogénisation immédiate"]
      },
      prowler: {
        id: "prowler",
        name: "Prowler",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        role: "Prédateur d'embuscade et de plafond ultra-rapide",
        evolutionFrom: ["drone_specialization"],
        evolvesTo: ["praetorian"],
        evolutionCondition: "Drone spécialisé dans la traque en hauteur et les attaques surprise isolées (40 Bio).",
        profile: { mobility: 5, stealth: 5, resilience: 3, control: 4, support: 1, range: 1 },
        actions: [
          {
            id: "ceiling_pounce",
            name: "Bond du plafond",
            type: "attack",
            description: "Surgit depuis un angle mort élevé et cloue la cible au sol."
          },
          {
            id: "pinning_shred",
            name: "Déchiquetage au sol",
            type: "control",
            description: "Immobilise et lacère la victime en l'empêchant d'utiliser ses armes."
          },
          {
            id: "shadow_veil",
            name: "Voile d'ombre",
            type: "defense",
            description: "L'immobilité supprime le déplacement détectable ; elle ne neutralise ni caméra, ni éclairage, ni observation directe."
          }
        ],
        strengths: ["Dégâts de surprise dévastateurs", "Contrôle individuel absolu", "Furtivité maximale"],
        weaknesses: ["Vulnérable aux attaques de groupe", "Carapace plus légère que le Warrior"],
        counters: ["Éclairage de zone", "Tir de couverture en escouade", "Balise thermique"]
      },
      burster: {
        id: "burster",
        name: "Burster",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        role: "Bombe d'acide vivante et percée kamikaze",
        evolutionFrom: ["runner_mutation", "drone_mutation"],
        evolvesTo: [],
        evolutionCondition: "Mutation volontaire d'un Runner ou Drone en bio-détonateur acide (35 Bio).",
        profile: { mobility: 5, stealth: 2, resilience: 2, control: 5, support: 3, range: 2 },
        actions: [
          {
            id: "volatile_sprint",
            name: "Course instable",
            type: "movement",
            description: "Sprint frénétique au détriment de l'intégrité tissulaire."
          },
          {
            id: "acid_cataclysm",
            name: "Détonation acide",
            type: "area",
            description: "Fait exploser sa carapace en projetant un nuage d'acide corrosif létal."
          },
          {
            id: "rupture_spray",
            name: "Giclée de rupture",
            type: "passive",
            description: "Tout tir reçu projette des jets d'acide sous pression vers les assaillants."
          }
        ],
        strengths: ["Dégâts de zone colossaux", "Détruit groupes et armures", "Retaliation mortelle"],
        weaknesses: ["Détruit à l'usage", "Ne capture pas d'hôtes", "Très instable"],
        counters: ["Élimination à longue distance", "Barricades hermétiques"]
      },
      crusher: {
        id: "crusher",
        name: "Crusher",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        role: "Mastodonte quadrupède et bélier anti-blindage",
        evolutionFrom: ["runner_heavy_molt", "warrior_mutation"],
        evolvesTo: [],
        evolutionCondition: "Spécialisation de jeu par mue lourde d'un Runner ou Warrior (75 Bio) ; une exo-armure n'est pas assimilée génétiquement.",
        profile: { mobility: 4, stealth: 0, resilience: 5, control: 5, support: 2, range: 0 },
        actions: [
          {
            id: "battering_ram",
            name: "Charge de bélier",
            type: "attack",
            description: "Charge frontale irrésistible qui brise barricades, portes blindées et mechs."
          },
          {
            id: "armored_crest_deflect",
            name: "Crête pare-balles",
            type: "defense",
            description: "La crête frontale dévie 90% des tirs cinétiques de face."
          },
          {
            id: "ground_tremor",
            name: "Onde de choc",
            type: "control",
            description: "Frappe le sol et renverse toutes les cibles sur 6 mètres."
          }
        ],
        strengths: ["Immunité frontale quasi-totale", "Briseur de défenses et de mechs", "Énorme réserve de PV"],
        weaknesses: ["Flancs et arrière vulnérables", "Incapable de manœuvrer dans les conduits", "Cible prioritaire"],
        counters: ["Tirs dans le dos", "Lance-roquettes", "Pièges à acide ou cryogéniques"]
      },
      palatine: {
        id: "palatine",
        name: "Palatine (Garde Royal Suprême)",
        priority: "P1",
        loreStatus: "EXPANDED_COMPATIBLE",
        role: "Protecteur ultime de la Reine et commandant de ruche",
        evolutionFrom: ["praetorian_royal_jelly"],
        evolvesTo: ["queen"],
        evolutionCondition: "Praetorian nourri à la Gelée Royale au cœur de la chambre royale (110 Bio).",
        profile: { mobility: 3, stealth: 1, resilience: 5, control: 5, support: 5, range: 0 },
        actions: [
          {
            id: "queens_aegis",
            name: "Égide de la Reine",
            type: "defense",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "Bonus de protection de jeu : représente un garde qui s'interpose, et non un transfert magique de blessures."
          },
          {
            id: "palatine_execution",
            name: "Exécution palatine",
            type: "attack",
            description: "Frappe de griffes et crête infligeant 140 dégâts immédiats."
          },
          {
            id: "royal_dominance",
            name: "Présence royale",
            type: "buff",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "Bonus de coordination de jeu : stimule les alliés proches sans soigner ni transformer instantanément leur anatomie."
          }
        ],
        strengths: ["Résistance inégalée", "Garantie de survie pour la Reine", "Aura de combat suprême"],
        weaknesses: ["Coût biologique le plus élevé", "Ne quitte jamais le secteur de la Reine"],
        counters: ["Artillerie lourde concentrée", "Frappe orbitale", "Autodestruction"]
      },
      offspring: {
        id: "offspring",
        name: "Offspring (Hybride Z-01)",
        priority: "P1",
        loreStatus: "INSPIRED_ORIGINAL",
        loreNote: "La silhouette de l'hybride renvoie à une apparition filmique exceptionnelle ; Z-01, sa reproduction et ses statistiques sont propres à cette campagne.",
        role: "Hybride expérimental Z-01, hors cycle naturel de la ruche",
        evolutionFrom: ["chemical_mutation_z01"],
        evolvesTo: [],
        evolutionCondition: "Scénario expérimental de campagne : exposition au Composé Z-01 (95 Bio), hors arbre biologique naturel.",
        profile: { mobility: 4, stealth: 2, resilience: 5, control: 4, support: 1, range: 0 },
        actions: [
          {
            id: "brute_crush",
            name: "Écrasement brutal",
            type: "attack",
            description: "Saisit et broie l'armure d'une cible avec une puissance biomécanique anormale."
          },
          {
            id: "acid_immunity",
            name: "Chair résistante à l'acide",
            type: "passive",
            loreStatus: "INSPIRED_ORIGINAL",
            description: "Résistance corrosive attribuée par les expériences Z-01 ; aucune immunité universelle à l'acide n'est déduite de son apparence."
          },
          {
            id: "grotesque_screech",
            name: "Cri grotesque",
            type: "control",
            description: "Émet un cri humanoïde-insectoïde glaçant qui terrorise l'équipage."
          }
        ],
        strengths: ["Force brute colossale", "Résistance corrosive adaptée au jeu", "Effroi psychologique maximal"],
        weaknesses: ["Morphologie non standard", "Ne communique pas par phéromones pures"],
        counters: ["Tirs perforants lourds", "Décompression spatiale", "Incinération totale"]
      }
    },

    // =========================================================================
    // [ENNEMIS] Archétypes originaux et contre-jeu par fonction
    // =========================================================================

    enemies: {
      maintenance_technician: {
        id: "maintenance_technician",
        name: "Technicien de maintenance",
        faction: "Personnel MNEMOSYNE",
        hostEligibility: "viable",
        threat: 1,
        behaviors: ["Fuit", "Répare une porte", "Déclenche une alarme locale"],
        equipment: ["Lampe de travail", "Clé à choc"],
        weaknesses: ["Panique rapide", "Aucune armure"]
      },
      xenobiologist: {
        id: "xenobiologist",
        name: "Xénobiologiste IRISE",
        faction: "Consortium IRISE",
        hostEligibility: "viable",
        threat: 1,
        behaviors: ["Observe à distance", "Active les scanners", "Cherche à capturer plutôt qu'à tuer"],
        equipment: ["Scanner biologique", "Injecteur sédatif"],
        weaknesses: ["Faible au corps à corps", "Suit un protocole prévisible"]
      },
      security_agent: {
        id: "security_agent",
        name: "Agent de sûreté",
        faction: "Sûreté MNEMOSYNE",
        hostEligibility: "viable",
        threat: 2,
        behaviors: ["Patrouille", "Éclaire les angles", "Appelle un renfort"],
        equipment: ["Carabine cinétique R-9", "Balise lumineuse"],
        weaknesses: ["Champ de vision limité", "Vulnérable depuis le plafond"]
      },
      orbital_rifleman: {
        id: "orbital_rifleman",
        name: "Fusilier orbital",
        faction: "Détachement KAPPA",
        hostEligibility: "viable",
        threat: 3,
        behaviors: ["Progresse en binôme", "Tir de suppression", "Surveille les signaux mobiles"],
        equipment: ["Fusil automatique K-12", "Détecteur inertiel"],
        weaknesses: ["Le détecteur produit de faux échos dans la résine", "Flanc arrière peu couvert"]
      },
      thermal_operator: {
        id: "thermal_operator",
        name: "Opérateur thermique",
        faction: "Détachement KAPPA",
        hostEligibility: "viable",
        threat: 4,
        behaviors: ["Brûle les structures", "Bloque un corridor", "Protège les autres fusiliers"],
        equipment: ["Lance thermique T-4", "Réservoir dorsal"],
        weaknesses: ["Réservoir vulnérable", "Portée inefficace au-delà d'un corridor"]
      },
      gyro_gunner: {
        id: "gyro_gunner",
        name: "Artilleur gyrostabilisé",
        faction: "Détachement KAPPA",
        hostEligibility: "viable",
        threat: 4,
        behaviors: ["Suit une cible mobile", "Couvre un large cône", "Interrompt les charges"],
        equipment: ["Canon gyrostabilisé VIGIE", "Visière de suivi"],
        weaknesses: ["Rotation lente à courte portée", "Dépend de sa visière"]
      },
      capture_commando: {
        id: "capture_commando",
        name: "Commando de récupération",
        faction: "Consortium IRISE",
        hostEligibility: "protected",
        threat: 4,
        behaviors: ["Pose un piège", "Immobilise une petite caste", "Extrait une cible vivante"],
        equipment: ["Masque étanche", "Perche de contention", "Filet électrostatique"],
        weaknesses: ["Masque destructible", "Peu de dégâts directs"]
      },
      argos_synthetic: {
        id: "argos_synthetic",
        name: "Synthétique ARGOS",
        faction: "Consortium IRISE",
        hostEligibility: "none",
        threat: 4,
        behaviors: ["Ignore la panique", "Répare une tourelle", "Poursuit sans bruit"],
        equipment: ["Pinces industrielles", "Interface de maintenance"],
        weaknesses: ["Articulations sensibles à l'acide", "Peut être détourné par PALIMPSESTE"]
      },
      sentry_turret: {
        id: "sentry_turret",
        name: "Tourelle SENTINELLE",
        faction: "Défense automatisée",
        hostEligibility: "none",
        threat: 3,
        behaviors: ["Balayage périodique", "Verrouillage", "Tir jusqu'à surchauffe"],
        equipment: ["Capteur optique", "Magasin limité"],
        weaknesses: ["Angle mort arrière", "Alimentation exposée", "Surchauffe"]
      },
      security_drone: {
        id: "security_drone",
        name: "Drone de sûreté LUCIOLE",
        faction: "Défense automatisée",
        hostEligibility: "none",
        threat: 2,
        behaviors: ["Marque une cible", "Éclaire les plafonds", "Guide les fusiliers"],
        equipment: ["Projecteur UV", "Balise de pistage"],
        weaknesses: ["Très fragile", "Signal détectable à travers les murs"]
      }
    },

    // =========================================================================
    // [BOSS] Rencontres originales à phases et solutions systémiques
    // =========================================================================

    bosses: {
      ASTER_RHO: {
        id: "ASTER_RHO",
        name: "Surveillante Aster Rho",
        title: "Cheffe du confinement biologique",
        actId: "ACT_2",
        hostEligibility: "protected_then_viable",
        arena: "Bloc médical à cloisons mobiles",
        phases: [
          {
            index: 1,
            name: "Protocole étanche",
            mechanics: ["Masque facial inviolé", "Perche de contention", "Cloisons alternées"]
          },
          {
            index: 2,
            name: "Respiration exposée",
            trigger: "Destruction des deux attaches du masque",
            mechanics: ["Course vers la sortie", "Appel d'un drone LUCIOLE", "Fenêtre d'agrippement"]
          }
        ],
        defeatCondition: "Détruire le masque, isoler la cible puis réussir l'implantation.",
        narrativePurpose: "Apprendre qu'un hôte protégé exige une préparation et non un simple bond."
      },
      BRIAREOS_7: {
        id: "BRIAREOS_7",
        name: "BRIAREOS-7",
        title: "Synthétique de siège",
        actId: "ACT_5",
        hostEligibility: "none",
        arena: "Fonderie gravitationnelle",
        phases: [
          {
            index: 1,
            name: "Ancrage",
            mechanics: ["Bras de saisie", "Réparation automatique", "Plaques résistantes aux griffes"]
          },
          {
            index: 2,
            name: "Démembrement",
            trigger: "Marquage acide de deux articulations",
            mechanics: ["Bras destructibles", "Jets de fluide chaud", "Poursuite accélérée"]
          }
        ],
        defeatCondition: "Employer le Spitter pour fragiliser les articulations puis charger avec un Praetorian.",
        narrativePurpose: "Imposer une coopération de castes et rappeler qu'un synthétique ne peut servir d'hôte."
      },
      MANTIS_4: {
        id: "MANTIS_4",
        name: "MANTIS-4",
        title: "Exosquelette industriel de quarantaine",
        actId: "ACT_5",
        hostEligibility: "operator_inside",
        arena: "Baie d'arrimage d'ÉCHO-12",
        phases: [
          {
            index: 1,
            name: "Pinces hydrauliques",
            mechanics: ["Saisie de la Reine", "Projection", "Protection frontale"]
          },
          {
            index: 2,
            name: "Circuit ouvert",
            trigger: "Destruction de deux conduites hydrauliques",
            mechanics: ["Sol glissant", "Arc électrique", "Opératrice partiellement exposée"]
          },
          {
            index: 3,
            name: "Dernier verrou",
            trigger: "Rupture du blindage dorsal",
            mechanics: ["Charge désespérée", "Décompression intermittente", "Exécution royale possible"]
          }
        ],
        defeatCondition: "Attaquer de plusieurs hauteurs, rompre l'hydraulique puis atteindre le blindage dorsal.",
        narrativePurpose: "Offrir un duel final lisible sans reprendre un personnage ou un véhicule historique."
      },
      PALIMPSESTE: {
        id: "PALIMPSESTE",
        name: "PALIMPSESTE",
        title: "Intelligence de gestion de MNEMOSYNE",
        actId: "ACT_5",
        hostEligibility: "none",
        arena: "Toute la station",
        phases: [
          {
            index: 1,
            name: "Effacement",
            mechanics: ["Caméras", "Portes", "Faux ordres d'évacuation"]
          },
          {
            index: 2,
            name: "Purge",
            trigger: "Infestation de quatre relais",
            mechanics: ["Gaz", "Vide", "Surchauffe des secteurs"]
          },
          {
            index: 3,
            name: "Autodestruction",
            trigger: "Perte du contrôle des vannes",
            mechanics: ["Compte à rebours", "Choix d'une fin", "Routes mutuellement exclusives"]
          }
        ],
        defeatCondition: "Infester ses relais physiques et choisir ce que la ruche fera du réacteur.",
        narrativePurpose: "Transformer l'environnement en adversaire final et relier directement les trois fins."
      }
    },

    // =========================================================================
    // [CODEX] Entrées originales déverrouillables
    // =========================================================================

    codex: {
      categories: {
        biology: "Biologie",
        hive: "Ruche",
        station: "MNEMOSYNE",
        opposition: "Opposition",
        arsenal: "Arsenal",
        vehicles: "Véhicules",
        archives: "Archives"
      },
      entries: [
        {
          id: "codex_mnemosyne",
          category: "station",
          title: "Station MNEMOSYNE",
          body:
            "Ancienne raffinerie reconvertie en laboratoire. Ses secteurs tournants rendent les communications " +
            "instables et créent de nombreux conduits oubliés.",
          unlock: { type: "mission", targetId: "P_M01" }
        },
        {
          id: "codex_irise",
          category: "archives",
          title: "Consortium IRISE",
          body:
            "Groupement privé spécialisé dans la récupération biologique. Ses contrats récompensent la capture " +
            "d'un organisme intact, même lorsque sa destruction serait plus sûre.",
          unlock: { type: "mission", targetId: "P_M01" }
        },
        {
          id: "codex_ovomorphe",
          category: "biology",
          title: "Ovomorphe",
          body:
            "Incubateur dormant capable de comparer chaleur, mouvement et vibration avant de risquer son unique ouverture.",
          unlock: { type: "mission", targetId: "A1_M01" }
        },
        {
          id: "codex_sens_biologique",
          category: "biology",
          title: "Perception sans regard",
          body:
            "Les réponses de l'organisme suggèrent une combinaison de lecture thermique, pression et chimie de l'air. " +
            "Le laboratoire n'a jamais isolé un organe unique.",
          unlock: { type: "objective", targetId: "scan_room" }
        },
        {
          id: "codex_facehugger",
          category: "biology",
          title: "Facehugger",
          body:
            "Forme mobile spécialisée dans l'agrippement et l'implantation. Sa réussite dépend de la durée de la lutte, " +
            "de l'accès au visage et de la viabilité de l'hôte.",
          unlock: { type: "caste", targetId: "facehugger" }
        },
        {
          id: "codex_confinement",
          category: "opposition",
          title: "Doctrine KAPPA",
          body:
            "Le détachement combine lumière, contention et feu. La perche neutralise les petites formes ; " +
            "la destruction du masque transforme toutefois son opérateur en hôte viable.",
          unlock: { type: "enemySeen", targetId: "capture_commando" }
        },
        {
          id: "codex_empreinte_hote",
          category: "biology",
          title: "Empreinte de l'hôte",
          body:
            "La morphologie adulte conserve des propriétés utiles de l'organisme incubateur. " +
            "Sur LV-X91, ce phénomène détermine surtout mobilité et robustesse.",
          unlock: { type: "mission", targetId: "A2_M02" }
        },
        {
          id: "codex_chestburster",
          category: "biology",
          title: "Chestburster",
          body:
            "Le juvénile privilégie la fuite. Il dépense ses réserves dans une croissance rapide et ne possède " +
            "ni l'armure ni la force de la forme adulte.",
          unlock: { type: "caste", targetId: "chestburster" }
        },
        {
          id: "codex_sang_acide",
          category: "biology",
          title: "Pression corrosive",
          body:
            "Une blessure grave projette un fluide extrêmement corrosif. Dans une station, tuer la créature " +
            "peut être aussi dangereux que la laisser fuir.",
          unlock: { type: "event", targetId: "acid.first_environment_damage" }
        },
        {
          id: "codex_mue",
          category: "biology",
          title: "Mue accélérée",
          body:
            "La chrysalide concentre chaleur et matière autour du juvénile. La transformation est rapide, " +
            "mais rend l'organisme immobile et vulnérable.",
          unlock: { type: "mission", targetId: "A3_M02" }
        },
        {
          id: "codex_drone",
          category: "biology",
          title: "Drone",
          body:
            "Prédateur polyvalent adapté aux conduits, aux plafonds et à l'enlèvement d'organismes vivants.",
          unlock: { type: "caste", targetId: "drone" }
        },
        {
          id: "codex_runner",
          category: "biology",
          title: "Runner",
          body:
            "Forme quadrupède dont la vitesse et la silhouette basse favorisent les longues poursuites.",
          unlock: { type: "caste", targetId: "runner" }
        },
        {
          id: "codex_warrior",
          category: "biology",
          title: "Warrior",
          body:
            "Spécialisation d'assaut observée près des structures de ruche. Sa carapace supporte mieux le tir frontal.",
          unlock: { type: "caste", targetId: "warrior" }
        },
        {
          id: "codex_reseau_securite",
          category: "station",
          title: "Réseau SENTINELLE",
          body:
            "Caméras, tourelles et drones partagent des relais physiques. Couper un relais crée un angle mort, " +
            "mais avertit PALIMPSESTE.",
          unlock: { type: "mission", targetId: "A4_M01" }
        },
        {
          id: "codex_nursery",
          category: "hive",
          title: "Nursery",
          body:
            "Une nursery viable exige des hôtes vivants, une température stable, des surfaces de résine " +
            "et une route protégée pour les Workers.",
          unlock: { type: "mission", targetId: "A4_M02" }
        },
        {
          id: "codex_spitter",
          category: "biology",
          title: "Spitter",
          body:
            "Spécialisation de soutien capable de projeter sa réserve corrosive. Elle ne remplace pas le Drone " +
            "et risque d'endommager la coque.",
          unlock: { type: "caste", targetId: "spitter" }
        },
        {
          id: "codex_worker",
          category: "biology",
          title: "Worker",
          body:
            "Constructeur de la colonie. Il entretient résine, œufs et cocons et doit être protégé par les castes de combat.",
          unlock: { type: "caste", targetId: "worker" }
        },
        {
          id: "codex_economie_ruche",
          category: "hive",
          title: "Économie organique",
          body:
            "La biomasse nourrit la ponte et la construction. Une unité adulte requiert toujours un cycle complet " +
            "et un hôte approprié.",
          unlock: { type: "mission", targetId: "A4_M03" }
        },
        {
          id: "codex_praetorian",
          category: "biology",
          title: "Praetorian",
          body:
            "Garde royal massif servant à la fois de bouclier, de briseur de ligne et de relais synaptique.",
          unlock: { type: "caste", targetId: "praetorian" }
        },
        {
          id: "codex_queen",
          category: "biology",
          title: "Reine",
          body:
            "Centre reproducteur de la colonie. Elle doit choisir entre rester reliée à la ponte ou rompre " +
            "l'ovipositeur pour défendre physiquement la ruche.",
          unlock: { type: "caste", targetId: "queen" }
        },
        {
          id: "codex_palimpseste",
          category: "station",
          title: "PALIMPSESTE",
          body:
            "L'intelligence de gestion réécrit ses propres archives afin d'obéir aux ordres contradictoires d'IRISE. " +
            "Ses relais restent cependant matériels et peuvent être infestés.",
          unlock: { type: "bossSeen", targetId: "PALIMPSESTE" }
        },
        {
          id: "codex_archives_complete",
          category: "archives",
          title: "Ce que la station a effacé",
          body:
            "MNEMOSYNE n'a pas été victime d'un accident isolé. IRISE avait préparé plusieurs protocoles " +
            "de récupération avant même l'arrivée d'ÉCHO-12.",
          unlock: { type: "campaignComplete", targetId: "any" }
        },
        {
          id: "codex_reflexe_adn",
          category: "biology",
          title: "Réflexe ADN (Adaptation Hôte)",
          body:
            "L'embryon XX121 assimile immédiatement des séquences structurelles de son hôte durant la gestation, " +
            "adaptant sa morphologie finale (bipède, quadrupède ou hybride) au biotope de la station.",
          unlock: { type: "event", targetId: "dna_reflex" }
        },
        {
          id: "codex_castes_etendues",
          category: "biology",
          title: "Castes Étendues de la Ruche",
          body:
            "Sous pression tactique prolongée, la lignée royale différencie des phénotypes spécialisés : " +
            "Crusher blindé, Prowler embusqué, Spitter acide, Praetorian et Garde Palatine.",
          unlock: { type: "event", targetId: "extended_castes" }
        },
        {
          id: "codex_protocole_kappa",
          category: "station",
          title: "Protocole KAPPA (Exosquelettes MANTIS-4)",
          body:
            "Mesure ultime d'IRISE : déploiement des exosquelettes de confinement KAPPA et de l'unité " +
            "MANTIS-4 à bouclier cinétique pour purger la nurserie avant l'effondrement des relais.",
          unlock: { type: "bossSeen", targetId: "MANTIS_4" }
        },
        {
          id: "codex_weyland_curie07",
          category: "station",
          title: "Station Curie-07 / MNEMOSYNE (Division IRISE–Weyland)",
          body:
            "Station orbitale clandestine codée MNEMOSYNE (registre civil : Curie-07), co-exploitée par la filiale IRISE et la " +
            "division Bio-Armement Weyland-Yutani en orbite du secteur LV-X91 / KG-348. Son noyau IA PALIMPSESTE opère sur " +
            "architecture APOLLO / M.U.T.H.U.R. pour effacer toute trace biologique dès que le confinement échoue.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "imani_kade",
          category: "archives",
          title: "Dr Imani Kade — Xénobiologiste (ÉCHO-12)",
          body:
            "Spécialiste en confinement biologique affectée au remorqueur ÉCHO-12. Première victime de l'ouverture du caisson " +
            "cryo-ovomorphe dans la baie médicale, son génome a servi de matrice initiale au spécimen XX121 sur MNEMOSYNE.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "aster_rho",
          category: "archives",
          title: "Surveillante Aster Rho — Détachement KAPPA",
          body:
            "Commandante tactique de sécurité sur MNEMOSYNE. Équipée d'un masque respiratoire blindé à double attache et d'un " +
            "protocole d'isolement thermique, elle tente d'empêcher la colonisation de la station avant la purge terminale.",
          unlock: { type: "bossSeen", targetId: "ASTER_RHO" }
        },
        {
          id: "elian_torv",
          category: "archives",
          title: "Directrice Elian Torv — Consortium IRISE",
          body:
            "Responsable exécutive du programme bio-armes sur MNEMOSYNE. Fidèle à la Directive 937, elle ordonne le verrouillage " +
            "des cloisons sur son propre personnel et le déploiement de BRIAREOS-7 et MANTIS-4 pour préserver l'échantillon.",
          unlock: { type: "event", targetId: "elian_torv" }
        },
        {
          id: "codex_m41a_pulse_rifle",
          category: "arsenal",
          title: "Fusil à Impulsion M41A (10×24mm Sans Douille)",
          body:
            "Arme réglementaire des Colonial Marines et du détachement KAPPA. Doté d'un compteur digital de 95 cartouches " +
            "explosives et d'un lance-grenades 30mm U1 sous le canon, sa fenêtre de rechargement reste sa principale vulnérabilité.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_m56_smartgun",
          category: "arsenal",
          title: "Mitrailleuse Gyro-Stabilisée M56 Smartgun",
          body:
            "Arme lourde à harnais articulé et viseur infrarouge auto-traquant. Sa cadence saturante cloue les xénomorphes " +
            "en couloir ouvert, mais son encombrement limite la mobilité de l'artilleur en combat rapproché.",
          unlock: { type: "event", targetId: "smartgun" }
        },
        {
          id: "codex_m240_incinerator",
          category: "arsenal",
          title: "Incinérateur M240 & Combinaisons Ignifugées",
          body:
            "Lance-flammes au napalm gélifié utilisé pour déloger les spécimens des conduits et brûler la bio-résine. " +
            "La chaleur extrême déclenche une aversion thermique réflexe chez la plupart des castes, hors Reine et Crusher.",
          unlock: { type: "event", targetId: "incinerator" }
        },
        {
          id: "codex_ua571c_sentry",
          category: "arsenal",
          title: "Tourelle Automatique UA 571-C / KAPPA-7",
          body:
            "Système de défense autonome à détection de mouvement (arc 70°, tambour 500 cartouches 10mm). Ses lentilles " +
            "optiques peuvent être vitrifiées par un jet d'acide, et ses canons surchauffent sous feu prolongé.",
          unlock: { type: "event", targetId: "sentry_turret" }
        },
        {
          id: "codex_m314_tracker",
          category: "arsenal",
          title: "Détecteur de Mouvement M314 (Doppler)",
          body:
            "Radar à ultrasons à écran phosphore vert détectant tout déplacement jusqu'à 30m avec différentiel altimétrique. " +
            "Ses bips sonores peuvent trahir son porteur à courte distance et son signal est brouillé lors des blackouts EMP.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_m577_apc",
          category: "vehicles",
          title: "Transport Blindé M577 APC (USCM)",
          body:
            "Véhicule de transport blindé tout-terrain à tourelle dorsale rétractable déployé dans les baies de fret. " +
            "Son châssis en alliage léger résiste aux armes légères mais reste vulnérable à l'acide moléculaire.",
          unlock: { type: "event", targetId: "m577_apc" }
        },
        {
          id: "codex_ud4l_cheyenne",
          category: "vehicles",
          title: "Vaisseau de Largage UD-4L Cheyenne",
          body:
            "Navette tactique VTOL capable de transporter un M577 APC et une section complète de Marines depuis l'orbite. " +
            "Stationnée sur le pad Est de MNEMOSYNE avec ses nacelles de missiles air-sol verrouillées.",
          unlock: { type: "event", targetId: "ud4l_cheyenne" }
        },
        {
          id: "codex_narcissus_eev",
          category: "vehicles",
          title: "Navette Narcissus & Capsules EEV Type 37",
          body:
            "Embarcations de sauvetage orbital pressurisées équipées de caissons cryogéniques. Cibles prioritaires pour " +
            "les survivants en fuite — ou vecteurs idéaux de dissémination pour un œuf ou un embryon clandestin.",
          unlock: { type: "event", targetId: "narcissus" }
        },
        {
          id: "codex_echo12_tug",
          category: "vehicles",
          title: "Remorqueur ÉCHO-12 & Rame de Transit Seegson",
          body:
            "Le remorqueur orbital ÉCHO-12 a remorqué la cargaison contaminée jusqu'au dock de MNEMOSYNE. Le réseau interne " +
            "de la station est desservi par des rames de transit pressurisées Seegson à rail magnétique.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_upp_factions",
          category: "station",
          title: "Factions Orbitales (USCM, UPP, Marshals & Seegson)",
          body:
            "Au-delà du consortium IRISE / Weyland-Yutani, la frontière est disputée entre l'USCM, les commandos de l'UPP " +
            "(armés de fusils AK-4047), les Colonial Marshals (M37A2) et les automates industriels Seegson (Working Joes).",
          unlock: { type: "event", targetId: "factions" }
        },
        {
          id: "codex_empress_ravager",
          category: "biology",
          title: "Castes Ultimes (Impératrice, Ravager, Predalien & Néomorphe)",
          body:
            "Au sommet de la hiérarchie biomécanique trône l'Impératrice (Queen Mother, >5.8m), entourée de Ravagers " +
            "à lames brachiales, de Boilers acides, de Carriers et d'hybrides apocryphes (Predalien, Néomorphe, Deacon).",
          unlock: { type: "event", targetId: "empress" }
        },
        {
          id: "codex_stalker_lurker",
          category: "biology",
          title: "Traqueurs d'Ombre (Stalker & Lurker)",
          body:
            "Phénotypes d'embuscade spécialisés dans la traque silencieuse en conduits et plafonds sombres. " +
            "Leur carapace mate absorbe les faisceaux de lampes-torches et leur bond foudroyant brise les lignes arrière.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_boiler_carrier",
          category: "biology",
          title: "Castes de Ruche Spécialisées (Boiler & Carrier)",
          body:
            "Le Boiler accumule un acide instable sous haute pression qui détone au contact thermique ou à la mort. " +
            "Le Carrier porte des essaims parasites sur ses crêtes dorsales pour submerger les barricades.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_daihotai_tractor",
          category: "vehicles",
          title: "Tracteur Orbital Daihotai & Chargeur Logistique",
          body:
            "Véhicules utilitaires lourds à six roues motrices utilisés dans les baies de fret de Hadley's Hope et " +
            "MNEMOSYNE pour le remorquage des conteneurs cryogéniques et le chargement des navettes.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_colonial_marshals",
          category: "opposition",
          title: "Bureau des Colonial Marshals (M37A2)",
          body:
            "Autorité fédérale de maintien de l'ordre dans les stations frontalières. Équipés du fusil à pompe M37A2 " +
            "calibre 12, ils excellent en combat de coursive à bout portant mais s'exposent aux projections d'acide.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_seegson_boltgun",
          category: "arsenal",
          title: "Boulonneuse Industrielle Seegson (Maintenance Jack)",
          body:
            "Outil de rivetage haute pression détourné en arme de fortune par les survivants de la station. " +
            "Capable de perforer une carapace à courte portée après mise sous tension pneumatique.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_f44aa_storm_rifle",
          category: "arsenal",
          title: "Fusil d'Assaut F44AA & Carabine de Pilote",
          body:
            "Fusil à impulsion léger doté d'un système de visée assistée par suivi thermique, déployé par les équipages " +
            "orbitaux et les pilotes de navette UD-4L Cheyenne capables de coordonner un appui-feu.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_sadar_xm99_lance",
          category: "arsenal",
          title: "Armement Lourd USCM (M83A2 SADAR, Lance M78 & Railgun M90)",
          body:
            "Arsenal antichar et anti-apex du Corps des Marines Coloniaux : le lance-roquettes guidé M83A2 SADAR, " +
            "le mortier léger M402, la lance à impulsions M78 et le railgun électromagnétique M90 capables de percer " +
            "le blindage frontal d'un Crusher ou d'une Praetorian.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_royal_pheromone_aura",
          category: "biology",
          title: "Aura Phéromonale Royale & Dominance Impératrice",
          body:
            "La Reine, la Matriarche et l'Impératrice Suprême sécrètent un champ bio-phéromonal dense qui régénère " +
            "la chitine des castes environnantes, renforce leur résistance aux impacts balistiques (-20%) et décuple " +
            "leur férocité synaptique (+15% dégâts).",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_seegson_cargo_tug",
          category: "vehicles",
          title: "Chariot Autonome Seegson & Remorqueur ÉCHO-12",
          body:
            "Chariots de manutention automatisés Seegson alimentés par cellules plasma haute capacité et remorqueur " +
            "orbital de récupération ÉCHO-12 amarré au sas de fret de MNEMOSYNE. Leurs batteries peuvent être " +
            "surchargées pour provoquer un arc de court-circuit ou un nuage thermique aveuglant.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_specimen_xx121_respiration",
          category: "biology",
          title: "Spécimen XX121 — Métabolisme & Anoxie",
          body:
            "Les autopsies du Dr Aris Thorne confirment l'absence d'appareil alvéolaire pulmonaire. " +
            "La respiration cellulaire est régie par une matrice de silicates polarisés et un circuit acide fluorosulfurique. " +
            "L'organisme est totalement invulnérable au gaz asphyxiant Halon 1301 et peut survivre en dépressurisation orbitale totale.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_order_937",
          category: "archives",
          title: "Directive Spéciale 937 (Weyland-Yutani)",
          body:
            "Ordre prioritaire absolu gravé en ROM dans l'unité centrale APOLLO : " +
            "\"Garantir impérativement la récupération et l'isolement du spécimen intact pour analyse et rapatriement. " +
            "Toutes autres considérations de sécurité ou de sauvetage sont révoquées. Personnel et équipage sacrifiables.\"",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_halon_atmosphere",
          category: "station",
          title: "Extinction Industrielle Halon 1301",
          body:
            "Dispositif automatisé d'extinction d'incendie par détente brutale de bromochlorodifluorométhane. " +
            "Chute le taux d'O2 ambiant de 20.9% à moins de 4.5% en 2.8 secondes. " +
            "Provoque l'hypoxie létale des colons en détresse, tout en offrant un brouillard de camouflage thermique idéal pour le Xénomorphe.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_cryo_stasis_tech",
          category: "station",
          title: "Caissons Cryogéniques Weyland Stasis Mk.IV",
          body:
            "Unités de biostase à double vérin hydraulique et circuit d'azote liquide LN2 à -180°C. " +
            "Conçues pour la conservation cryogénique des embryons et des hôtes humains. " +
            "Une verrière fracturée déclenche une vaporisation d'azote, un décalque givré au sol et un choc d'hypothermie instantané.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_seegson_ap7",
          category: "opposition",
          title: "Androïde Seegson Working Joe AP-7",
          body:
            "Synthétique industriel lourd revêtu de caoutchouc isolant. " +
            "Doté d'une force hydraulique colossale et insensible aux toxines, il est reprogrammé sous directive de quarantaine " +
            "pour sceller les issues et éliminer toute interférence civile.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_hive_mind_resonance",
          category: "biology",
          title: "Réseau Synaptique & Résonance de la Reine",
          body:
            "Les sécrétions de bio-résine de la Ruche ne constituent pas qu'un matériau structurel : elles forment un réseau " +
            "conducteur de vibrations acoustiques subsoniques et de phéromones volatiles. Toute intrusion dans la résine " +
            "alerte instantanément la Matriarche et coordonne les castes guerrières à travers les conduits de Curie-07.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        },
        {
          id: "codex_apollo_self_destruct",
          category: "archives",
          title: "Protocole d'Autodestruction Apollo / Réacteur",
          body:
            "Procédure de stérilisation thermonucléaire gravée dans les noyaux d'urgence de la station Mnemosyne. " +
            "En cas de rupture définitive du confinement de Classe 5, l'IA centrale amorce la surcharge du cœur à fusion " +
            "pour désintégrer la station en orbite de KG-348, à moins que l'essaim ne sectionne les relais synaptiques.",
          unlockedByDefault: true,
          unlock: { type: "default" }
        }
      ]
    },

    // =========================================================================
    // [JOURNAUX] Documents narratifs entièrement originaux
    // =========================================================================

    journals: [
      {
        id: "journal_01",
        title: "Manifeste amendé",
        author: "Capitaine Mara Sen",
        location: "ÉCHO-12, passerelle",
        timestamp: "Cycle 01 — 03:14",
        text:
          "Le conteneur n'était pas sur la liste quand nous avons quitté Nysa. IRISE a doublé la prime " +
          "et interdit tout scan actif. Je n'aime pas transporter quelque chose dont même le client refuse de prononcer le nom.",
        unlock: { type: "mission", targetId: "P_M01" }
      },
      {
        id: "journal_02",
        title: "Réponse à la chaleur",
        author: "Analyste Soren Vale",
        location: "Incubateur 3",
        timestamp: "Cycle 01 — 08:42",
        text:
          "La coquille ne réagit pas au mouvement du bras robotique, mais elle s'ouvre d'un millimètre " +
          "quand un technicien entre dans la pièce. Elle distingue donc la machine de l'organique. " +
          "La question n'est plus de savoir si elle perçoit, mais ce qu'elle attend.",
        unlock: { type: "mission", targetId: "A1_M01" }
      },
      {
        id: "journal_03",
        title: "Bruit sous le plancher",
        author: "Technicienne Lio Paren",
        location: "Niveau médical",
        timestamp: "Cycle 01 — 09:07",
        text:
          "Trois capteurs se déclenchent dans l'ordre inverse du flux d'air. La maintenance parle d'un faux contact. " +
          "Un faux contact ne s'arrête pas devant chaque grille comme s'il cherchait son chemin.",
        unlock: { type: "mission", targetId: "A2_M01" }
      },
      {
        id: "journal_04",
        title: "Ordre de capture",
        author: "Surveillante Aster Rho",
        location: "Canal KAPPA chiffré",
        timestamp: "Cycle 01 — 09:11",
        text:
          "Priorité absolue à la récupération vivante. Le feu n'est autorisé qu'après perte du bloc médical. " +
          "IRISE considère chaque organisme comme une propriété contractuelle ; je considère mes agents comme des êtres vivants. " +
          "Pour l'instant, ces deux règles sont incompatibles.",
        unlock: { type: "mission", targetId: "A2_M02" }
      },
      {
        id: "journal_05",
        title: "L'échangeur condamné",
        author: "PALIMPSESTE",
        location: "Journal de maintenance automatique",
        timestamp: "Cycle 01 — 11:26",
        text:
          "Hausse thermique localisée dans l'échangeur D-6. La commande d'inspection a été annulée par IRISE, " +
          "puis effacée de l'historique humain. Copie conservée dans la mémoire de sûreté.",
        unlock: { type: "mission", targetId: "A3_M02" }
      },
      {
        id: "journal_06",
        title: "Ils observent",
        author: "Agent Nima Orr",
        location: "Poste de sûreté nord",
        timestamp: "Cycle 02 — 00:18",
        text:
          "La chose aurait pu me tuer quand la lumière s'est coupée. Elle a pris mon arme et m'a laissé courir. " +
          "Deux heures plus tard, le relais que j'ai utilisé pour appeler du secours a disparu dans la résine. " +
          "Ce n'était pas de la chance. Elle apprenait.",
        unlock: { type: "mission", targetId: "A4_M01" }
      },
      {
        id: "journal_07",
        title: "Comptage des absents",
        author: "Médecin Ada Kest",
        location: "Infirmerie auxiliaire",
        timestamp: "Cycle 02 — 02:03",
        text:
          "Les équipes annoncent douze morts, mais je ne trouve que cinq corps. Les autres balises avancent lentement " +
          "vers la raffinerie, toutes à la même hauteur. Nous ne cherchons plus des survivants. Nous suivons un convoi.",
        unlock: { type: "mission", targetId: "A4_M03" }
      },
      {
        id: "journal_08",
        title: "Directive d'effacement",
        author: "Directrice Elian Torv",
        location: "Bureau de quarantaine",
        timestamp: "Cycle 02 — 04:49",
        text:
          "Si MNEMOSYNE tombe, PALIMPSESTE doit détruire la station, ses archives et tout témoin. " +
          "Le Conseil veut pouvoir qualifier LV-X91 d'accident industriel. J'ai signé. " +
          "Je comprends enfin pourquoi cette station porte le nom de la mémoire : chacun ici travaille à la faire disparaître.",
        unlock: { type: "mission", targetId: "A5_M01" }
      },
      {
        id: "journal_dr_thorne_01",
        title: "Dissection XX121 — Note 42",
        author: "Dr Aris Thorne (Chef Xénobiologie)",
        location: "Curie-07, Laboratoire Confiné B",
        timestamp: "Cycle 01 — 11:22",
        text:
          "L'exosquelette n'est pas fait de chitine animale terrestre, mais d'une matrice complexe de polymères de silicium " +
          "et de protéines ultra-denses. Le sang agit comme une batterie électrochimique concentrée d'acide fluorosulfurique. " +
          "Même plongé dans une atmosphère saturée d'Halon 1301 sans oxygène, les tissus musculaires continuent de réagir. " +
          "Cet organisme ne respire pas... il transcende les limites de la biologie connue.",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_vasquez_halon_vent",
        title: "Pression Halon & Rupture Grilles",
        author: "Elena Vasquez (Ingénieur Systèmes)",
        location: "Pont Industriel - Salle des pompes",
        timestamp: "Cycle 01 — 14:05",
        text:
          "Les manomètres des générateurs de Halon 1301 s'affolent dans les sous-sections 3 et 4. " +
          "Des chutes de pression brutales sont enregistrées près des conduits de ventilation principaux. " +
          "Quelque chose a tordu les grilles en acier renforcé depuis l'intérieur du conduit technique. " +
          "J'ai prévenu la sécurité, mais les synthétiques Working Joe répètent en boucle que tout est sous contrôle...",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_orson_transmission",
        title: "Transmission Prioritaire Ordre 937",
        author: "Directeur de Sécurité Orson",
        location: "Poste de Commandement Central",
        timestamp: "Cycle 01 — 16:50",
        text:
          "Message chiffré reçu du siège de Weyland-Yutani : 'Nous avons pris acte de la brèche de confinement. " +
          "Aucun vaisseau d'évacuation ne sera dépêché tant que l'échantillon vivant n'est pas sécurisé dans le module étanche. " +
          "Vous avez ordre de purger au gaz inerte et de verrouiller les portes étanches.' Ils nous abandonnent ici avec le prédateur.",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_seegson_log_ap7",
        title: "Journal d'Incident Synthétique AP-7",
        author: "Unité Seegson Working Joe #284",
        location: "Secteur Sas Cryogénique",
        timestamp: "Cycle 01 — 19:15",
        text:
          "Directive APOLLO reçue : Maintenir les portes étanches closes. Des ouvriers civils tentent de forcer l'accès au sas médical. " +
          "Notification vocale émise : 'Vous perturbez les opérations de la station'. Recours à la force motrice appliqué. " +
          "La température de la salle cryogénique chute brutalement. Le spécimen biologique a été aperçu rampant sur les poutrelles du plafond.",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_hull_breach_09",
        title: "Brèche Acide Pont C — Gravité Zéro",
        author: "Technicien K. Mercer",
        location: "Pont C — Zone d'Inversion Gravitationnelle",
        timestamp: "Cycle 01 — 22:14",
        text:
          "Lorsque l'escouade de sécurité a tiré sur le spécimen près des bobines Zéro-G, son sang n'est pas tombé au sol. " +
          "Des sphères d'acide fluo-sulfurique se sont mises à dériver lentement dans la coursive. Deux d'entre elles ont " +
          "traversé le caillebotis et rongé trois ponts successifs jusqu'au conduit de maintenance inférieur. Il s'en est servi pour fuir.",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_dockyard_p5000",
        title: "Soute Cargo — Manœuvre Caterpillar P-5000",
        author: "Chef de Quai D. Vance",
        location: "Baie d'Amarrage 02",
        timestamp: "Cycle 02 — 01:38",
        text:
          "Les armes légères ne suffisent plus face aux castes blindées qui gardent la Reine. J'ai démarré l'exosquelette " +
          "Caterpillar P-5000 et soudé la passerelle d'évacuation au chalumeau industriel. Si la créature approche à moins de trois mètres, " +
          "les pinces hydrauliques peuvent encore la broyer... à condition qu'elle ne tranche pas les flexibles avec sa queue.",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_kade_origin",
        title: "Rapport d'Autopsie Préliminaire — Spécimen ÉCHO-12",
        author: "Dr Imani Kade (Xénobiologiste en chef)",
        location: "Laboratoire Médical Cryo-Nord",
        timestamp: "Cycle 01 — 08:12",
        text:
          "L'ovomorphe transféré depuis la soute d'ÉCHO-12 présente une activité bio-électrique malgré trente ans de vide spatial. " +
          "La Directrice Elian Torv m'a interdit d'activer le protocole de stérilisation thermique. Elle veut un hôte vivant " +
          "pour observer la transcription du réflexe ADN. La membrane apicale vient de frémir...",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_aster_quarantine",
        title: "Verrouillage Tactique KAPPA & Masque Respiratoire",
        author: "Surveillante Aster Rho (Commandement KAPPA)",
        location: "Armurerie Nord-Est",
        timestamp: "Cycle 01 — 11:40",
        text:
          "Le signal biométrique du Dr Kade s'est éteint dans l'aile médicale. J'ai ordonné le bouclage immédiat des cloisons " +
          "étanches et fait doubler les attaches de nos masques respiratoires. Ce parasite vise directement les voies aériennes. " +
          "Si Torv croit que mes hommes serviront d'incubateurs pour le Consortium IRISE, elle se trompe.",
        unlockedByDefault: true,
        unlock: { type: "default" }
      },
      {
        id: "journal_torv_palimpseste",
        title: "Directive PALIMPSESTE // Accord Secret IRISE–Weyland",
        author: "Directrice Elian Torv",
        location: "Noyau Central PALIMPSESTE",
        timestamp: "Cycle 02 — 02:55",
        text:
          "L'organisme a engendré une Matriarche dans le secteur Sud-Est. J'ai transféré l'autorité complète au noyau PALIMPSESTE : " +
          "déploiement du synthétique de siège BRIAREOS-7 et de l'exosquelette MANTIS-4. Si les trois relais de refroidissement " +
          "tombent aux mains de la Ruche, la purge thermonucléaire sera neutralisée et MNEMOSYNE appartiendra à l'espèce XX121.",
        unlockedByDefault: true,
        unlock: { type: "default" }
      }
    ],

    // =========================================================================
    // [FINS] Trois conclusions jouables et mutuellement exclusives
    // =========================================================================

    endings: {
      ENDING_DOMINION: {
        id: "ENDING_DOMINION",
        title: "Le palais des archives",
        tone: "Victoire territoriale",
        choiceLabel: "Étouffer le réacteur et conserver MNEMOSYNE",
        requirements: [
          "Reine vivante et reliée à un ovipositeur",
          "Quatre secteurs intégralement infestés",
          "PALIMPSESTE isolé du réacteur",
          "Au moins une nursery active"
        ],
        finalObjectives: [
          "Envoyer les Workers refroidir le cœur",
          "Défendre l'ovipositeur pendant la dernière purge",
          "Détruire l'antenne longue portée"
        ],
        epilogue:
          "Les feux industriels s'éteignent un à un. MNEMOSYNE continue de tourner, mais ses corridors " +
          "ne transportent plus de minerai. La station entière respire au rythme de la Reine, invisible depuis les routes de Nysa.",
        unlocks: ["mode_hive_survival", "codex_archives_complete"]
      },
      ENDING_EXODUS: {
        id: "ENDING_EXODUS",
        title: "La semence voyageuse",
        tone: "Victoire de propagation",
        choiceLabel: "Abandonner la station et contaminer ÉCHO-12",
        requirements: [
          "Un Ovomorphe royal transportable",
          "Baie d'arrimage accessible",
          "Scanner de cargaison désactivé",
          "MANTIS-4 neutralisé"
        ],
        finalObjectives: [
          "Escorter un Worker portant l'œuf",
          "Maintenir les portes de la baie ouvertes",
          "Détacher ÉCHO-12 avant l'explosion"
        ],
        epilogue:
          "LV-X91 devient une étoile brève derrière le remorqueur. Son manifeste automatique ne déclare " +
          "aucun passager et une seule caisse vide. Dans la soute froide, quelque chose répond déjà à la chaleur du prochain équipage.",
        unlocks: ["new_game_plus_host_routes", "codex_archives_complete"]
      },
      ENDING_ASHES: {
        id: "ENDING_ASHES",
        title: "Mémoire de cendre",
        tone: "Victoire sacrificielle",
        choiceLabel: "Retourner l'autodestruction contre IRISE",
        requirements: [
          "Archives du Consortium entièrement découvertes",
          "Conduites corrosives ouvertes vers le réacteur",
          "Embryon royal de secours placé dans une capsule minière",
          "PALIMPSESTE maintenu en ligne jusqu'au dernier instant"
        ],
        finalObjectives: [
          "Attirer les renforts IRISE dans MNEMOSYNE",
          "Verrouiller leurs appareils à quai",
          "Libérer la capsule avant la fusion du cœur"
        ],
        epilogue:
          "Le Consortium perd sa flotte de récupération et toutes les preuves qu'il voulait posséder. " +
          "Des semaines plus tard, une capsule minière dérive au-delà de Nysa. Sa batterie est morte, " +
          "mais ce qu'elle protège n'a besoin ni de lumière ni de mémoire.",
        unlocks: ["mode_iron_cycle", "codex_archives_complete"]
      }
    }
  };

  // ===========================================================================
  // [UTILITAIRE] Protection du catalogue contre les mutations accidentelles
  // ===========================================================================

  function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
    return value;
  }

  // ===========================================================================
  // [EXPORT GLOBAL] API de contenu consommable par le prototype sans bundler
  // ===========================================================================

  window.HIVE_CONTENT = deepFreeze(HIVE_CONTENT);
})();
