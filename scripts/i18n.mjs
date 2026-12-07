export const LANGUAGES=Object.freeze({"pt-BR":"Português (Brasil)",en:"English",es:"Español",ru:"Русский",de:"Deutsch",fr:"Français",it:"Italiano"});
const rows=[
["Descanso curto","Short rest","Descanso corto","Короткий отдых","Kurze Rast","Repos court","Riposo breve"],
["Descanso longo","Long rest","Descanso largo","Долгий отдых","Lange Rast","Repos long","Riposo lungo"],
["Seguro","Safe","Seguro","Безопасно","Sicher","Sûr","Sicuro"],
["Exposto","Exposed","Expuesto","Открытая местность","Ungeschützt","Exposé","Esposto"],
["Hostil","Hostile","Hostil","Враждебно","Feindlich","Hostile","Ostile"],
["Sobrevivência e descanso","Survival and rest","Supervivencia y descanso","Выживание и отдых","Überleben und Rast","Survie et repos","Sopravvivenza e riposo"],
["Personagem","Character","Personaje","Персонаж","Charakter","Personnage","Personaggio"],
["Tipo de descanso","Rest type","Tipo de descanso","Тип отдыха","Rasttyp","Type de repos","Tipo di riposo"],
["Vida","Hit points","Puntos de golpe","Хиты","Trefferpunkte","Points de vie","Punti ferita"],
["Estresse","Stress","Estrés","Стресс","Stress","Stress","Stress"],
["Exaustão","Exhaustion","Agotamiento","Истощение","Erschöpfung","Épuisement","Indebolimento"],
["Ambiente","Environment","Entorno","Среда","Umgebung","Environnement","Ambiente"],
["O mestre define o ambiente; ele afeta apenas o estresse opcional.","The GM sets the environment; it affects only optional stress.","El DJ define el entorno; solo afecta al estrés opcional.","Ведущий задаёт среду; она влияет только на необязательный стресс.","Die Spielleitung legt die Umgebung fest; sie beeinflusst nur den optionalen Stress.","Le MJ définit l'environnement ; il affecte uniquement le stress facultatif.","Il GM definisce l'ambiente; influisce solo sullo stress opzionale."],
["Provisões","Supplies","Provisiones","Припасы","Vorräte","Provisions","Scorte"],
["Comida","Food","Comida","Еда","Nahrung","Nourriture","Cibo"],
["Água","Water","Agua","Вода","Wasser","Eau","Acqua"],
["Nada","None","Nada","Нет","Nichts","Aucun","Niente"],
["Fornecida externamente","Provided externally","Proporcionada externamente","Предоставлено извне","Extern bereitgestellt","Fourni de l'extérieur","Fornito esternamente"],
["Cada escolha consome uma unidade do inventário ao concluir o descanso.","Each selection consumes one inventory unit when the rest is completed.","Cada selección consume una unidad del inventario al finalizar el descanso.","Каждый выбор расходует одну единицу инвентаря при завершении отдыха.","Jede Auswahl verbraucht beim Abschluss der Rast eine Inventareinheit.","Chaque sélection consomme une unité d'inventaire à la fin du repos.","Ogni scelta consuma un'unità dell'inventario al termine del riposo."],
["Não precisa comer","Does not need food","No necesita comer","Не нуждается в еде","Benötigt keine Nahrung","N'a pas besoin de manger","Non ha bisogno di mangiare"],
["Não precisa beber","Does not need water","No necesita beber","Не нуждается в воде","Benötigt kein Wasser","N'a pas besoin de boire","Non ha bisogno di bere"],
["A recuperação de PV, dados de vida e recursos seguirá o descanso nativo.","HP, hit dice and resource recovery follow the native rest.","La recuperación de PG, dados de golpe y recursos sigue el descanso nativo.","Восстановление хитов, костей хитов и ресурсов следует штатным правилам отдыха.","Trefferpunkte, Trefferwürfel und Ressourcen werden gemäß der nativen Rast wiederhergestellt.","Les PV, dés de vie et ressources suivent le repos natif.","Il recupero di PF, dadi vita e risorse segue il riposo nativo."],
["Realizar descanso","Take rest","Realizar descanso","Отдохнуть","Rasten","Se reposer","Riposa"],
["Estresse previsto","Projected stress","Estrés previsto","Ожидаемый стресс","Voraussichtlicher Stress","Stress prévu","Stress previsto"],
["Estresse não será alterado.","Stress will not change.","El estrés no cambiará.","Стресс не изменится.","Stress bleibt unverändert.","Le stress ne changera pas.","Lo stress non cambierà."],
["Provisões insuficientes.","Insufficient supplies.","Provisiones insuficientes.","Недостаточно припасов.","Nicht genügend Vorräte.","Provisions insuffisantes.","Scorte insufficienti."],
["Não foi possível concluir o descanso.","Could not complete the rest.","No se pudo completar el descanso.","Не удалось завершить отдых.","Die Rast konnte nicht abgeschlossen werden.","Impossible de terminer le repos.","Impossibile completare il riposo."],
["Selecione um personagem que você controla.","Select a character you control.","Selecciona un personaje que controlas.","Выберите персонажа, которым управляете.","Wähle einen Charakter, den du kontrollierst.","Sélectionnez un personnage que vous contrôlez.","Seleziona un personaggio che controlli."],
["Conflito de atualização de provisões.","Supply update conflict.","Conflicto de actualización de provisiones.","Конфликт обновления припасов.","Konflikt bei der Aktualisierung der Vorräte.","Conflit de mise à jour des provisions.","Conflitto di aggiornamento delle scorte."],
["Abrir painel antes do descanso","Open panel before rest","Abrir panel antes del descanso","Открывать панель перед отдыхом","Panel vor der Rast öffnen","Ouvrir le panneau avant le repos","Apri pannello prima del riposo"],
["Consumir provisões no descanso curto","Consume supplies on short rest","Consumir provisiones en descanso corto","Расходовать припасы при коротком отдыхе","Vorräte bei kurzer Rast verbrauchen","Consommer des provisions au repos court","Consuma scorte nel riposo breve"],
["Habilitar estresse (regra opcional)","Enable stress (optional rule)","Activar estrés (regla opcional)","Включить стресс (необязательное правило)","Stress aktivieren (optionale Regel)","Activer le stress (règle facultative)","Attiva stress (regola opzionale)"],
["Limite de estresse","Stress limit","Límite de estrés","Предел стресса","Stressgrenze","Limite de stress","Limite stress"],
["Estresse recuperado em descanso seguro","Stress recovered on safe rest","Estrés recuperado en descanso seguro","Восстановление стресса при безопасном отдыхе","Stressabbau bei sicherer Rast","Stress récupéré au repos sûr","Stress recuperato nel riposo sicuro"],
["Estresse por nível de exaustão (0 = desativado)","Stress per exhaustion level (0 = disabled)","Estrés por nivel de agotamiento (0 = desactivado)","Стресс за уровень истощения (0 = выкл.)","Stress pro Erschöpfungsstufe (0 = deaktiviert)","Stress par niveau d'épuisement (0 = désactivé)","Stress per livello di indebolimento (0 = disattivato)"],
["Ambiente padrão","Default environment","Entorno predeterminado","Среда по умолчанию","Standardumgebung","Environnement par défaut","Ambiente predefinito"]
];
const dict=new Map(rows.map(x=>[x[0],x]));
export const translationKeys=Object.freeze([...dict.keys()]);
export function translate(key,language="pt-BR"){return dict.get(key)?.[Math.max(0,Object.keys(LANGUAGES).indexOf(language))]??key;}
export function hasTranslation(key,language){return !!dict.get(key)?.[Object.keys(LANGUAGES).indexOf(language)];}
