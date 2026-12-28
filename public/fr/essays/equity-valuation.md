---
title: "Valorisation des actions : comment savoir combien vaut vraiment une action ?"
slug: "equity-valuation"
date: "2023-06-01"
language: "fr"
topics: [valuation]
canonical: "https://kertin-blog.kkertin1214.workers.dev/fr/essays/equity-valuation"
summary: "Comprendre la valorisation des actions — des flux de trésorerie actualisés aux flux de trésorerie disponibles"
---

# Valorisation des actions : comment savoir combien vaut vraiment une action ?

Investir en actions consiste, par essence, à payer une somme aujourd'hui pour acquérir le droit à la valeur économique qu'une entreprise créera à l'avenir.

Mais il existe ici une question absolument centrale :

**Qu'est-ce qui devrait réellement déterminer le cours d'une action ?**

Le chiffre d'affaires de l'entreprise ? Le bénéfice net ? Le bénéfice par action (EPS) ? Le flux de trésorerie disponible (FCF) ? Ou les prévisions de croissance sur les dix prochaines années ?

Pourquoi certaines entreprises affichent-elles un P/E de seulement 10 et sont-elles pourtant jugées chères, tandis que certaines entreprises technologiques affichent un P/E de 40 à 50 et que les investisseurs sont toujours prêts à acheter ?

Pourquoi, alors que les bénéfices de Nvidia sont déjà stupéfiants, le marché doit-il encore relever sans cesse ses prévisions de bénéfices futurs pour soutenir un cours plus élevé ?

Pour comprendre ces questions, il faut d'abord mettre en place un cadre complet de valorisation des actions.

La valorisation des actions ne consiste pas à chercher une formule magique, mais à estimer, au moyen de différents modèles mathématiques, la valeur économique que l'entreprise créera à l'avenir.

## I. Les trois grands systèmes de valorisation des actions

D'un point de vue financier, les principaux modèles de valorisation des actions peuvent être répartis en trois grandes catégories.

Première catégorie

**Present Value Models — Méthodes d'actualisation des flux de trésorerie**

Il s'agit de prévoir les flux de trésorerie que l'entreprise pourra créer à l'avenir, puis d'actualiser ces flux pour obtenir leur valeur d'aujourd'hui.

- DCF : Discounted Cash Flow
- DDM : Dividend Discount Model
- FCFF / FCFE : valorisation par les flux de trésorerie disponibles

Deuxième catégorie

**Relative Valuation — Méthodes de valorisation relative**

Il s'agit de comparer la valorisation boursière d'entreprises similaires pour juger si le cours de l'action de la société cible est raisonnable.

- P/E : ratio cours/bénéfices
- P/S : ratio cours/chiffre d'affaires
- P/B : ratio cours/valeur comptable
- EV/EBITDA : multiple de la valeur d'entreprise
- EV/Sales : valeur d'entreprise / chiffre d'affaires

Troisième catégorie

**Asset-Based Valuation — Méthodes de valorisation fondées sur les actifs**

Il s'agit d'estimer la valeur des actifs de l'entreprise, d'en déduire les passifs, puis de calculer la valeur des capitaux propres.

- NAV : valeur nette d'inventaire
- Liquidation Value : valeur de liquidation
- RNAV : valeur nette d'inventaire réévaluée

Ces trois catégories de modèles répondent à des questions différentes :

- Actualisation des flux de trésorerie : combien d'argent cette entreprise pourra-t-elle créer à l'avenir ?
- Valorisation relative : combien le marché est-il prêt à payer pour des entreprises similaires ?
- Valorisation des actifs : si l'on recalcule les actifs et les passifs de l'entreprise, combien vaut-elle réellement ?

Pour la plupart des sociétés cotées capables de poursuivre leur activité, les première et deuxième catégories sont particulièrement importantes. Le CFA Institute retient également ces trois catégories comme cadre principal d'estimation de la valeur intrinsèque des actions.

## II. DCF : le modèle d'actualisation des flux de trésorerie futurs

### 1. Pourquoi l'argent futur ne vaut-il pas l'argent d'aujourd'hui ?

Supposons deux choix :

- Recevoir 100 dollars aujourd'hui.
- Recevoir 100 dollars dans cinq ans.

La plupart des gens choisiraient de recevoir l'argent aujourd'hui.

La raison est simple : l'argent d'aujourd'hui peut être investi et générer des rendements, et l'avenir comporte également de l'inflation, des risques de défaut et de l'incertitude.

C'est pourquoi la finance a introduit un concept important :

**Time Value of Money — la valeur temps de l'argent.**

Les flux de trésorerie futurs doivent être convertis en Present Value (valeur actuelle) d'aujourd'hui au moyen d'un Discount Rate (taux d'actualisation).

Formule :

$$
PV=\frac{FV}{(1+r)^n}
$$

Où :

- PV : Present Value, valeur actuelle.
- FV : Future Value, flux de trésorerie futur.
- r : taux d'actualisation.
- n : période de temps.

Par exemple, supposons que l'on puisse recevoir 100 dollars dans cinq ans, avec un taux d'actualisation de 10 % :

$$
PV=\frac{100}{(1.1)^5}=62.09
$$

Autrement dit, avec un taux de rendement exigé de 10 %, 100 dollars reçus dans cinq ans ne valent aujourd'hui qu'environ 62,09 dollars.

C'est là le fondement de tout le système de valorisation DCF.

### 2. Comment appliquer le DCF à la valorisation des actions ?

Supposons qu'une entreprise puisse générer chaque année des flux de trésorerie disponibles futurs.

Nous pouvons actualiser séparément les flux de trésorerie de chaque année future, puis les additionner :

$$
V=\sum_{t=1}^{n}\frac{CF_t}{(1+r)^t}
$$

Où :

- V : valeur de l'entreprise ou des capitaux propres, selon la définition des flux de trésorerie utilisée.
- CF : flux de trésorerie futurs.
- r : taux d'actualisation.

Il y a ici une prise de conscience très importante :

**La valeur d'une action est, par essence, la valeur actuelle de tous les avantages économiques futurs attribuables aux actionnaires.**

Mais les flux de trésorerie futurs d'une entreprise ne peuvent pas être prévus avec précision indéfiniment.

Par conséquent, la valorisation réelle est généralement divisée en deux phases :

1. Explicit Forecast Period : période de prévision explicite, généralement les 5 à 10 prochaines années.
2. Terminal Value : valeur terminale, qui représente la valeur de l'entreprise pendant la période d'exploitation restante après la période de prévision explicite.

**Structure de base de la valorisation DCF**

1. **Prévoir les flux de trésorerie futurs**

   Forecast Year 1 → Year 5 / Year 10

2. **Actualiser année par année**

   Convertir les flux de trésorerie de chaque année en valeur d'aujourd'hui.

3. **Calculer la Terminal Value**

   Estimer la valeur à long terme de l'entreprise après la fin de la période de prévision explicite.

4. **Actualiser la valeur terminale et additionner**

   Obtenir la valeur globale de l'entreprise, puis ajuster la dette, la trésorerie et autres éléments.

### 3. Terminal Value : pourquoi la valeur terminale est-elle si importante ?

Une entreprise ne peut pas cesser brusquement son activité à la fin de la période de prévision.

Il faut donc estimer tous les flux de trésorerie postérieurs à la période de prévision.

La méthode la plus couramment utilisée est le Gordon Growth Model (modèle de croissance perpétuelle de Gordon) :

$$
TV_n=\frac{FCF_{n+1}}{r-g}
$$

Où :

- FCF : flux de trésorerie disponibles de l'année suivante.
- r : taux d'actualisation.
- g : taux de croissance stable à long terme.

Par exemple :

Supposons qu'une entreprise atteigne 10 milliards de dollars de flux de trésorerie disponibles la cinquième année, avec une croissance à long terme prévue de 3 % par la suite et un taux d'actualisation de 9 %.

Flux de trésorerie de la sixième année :

$$
FCF_6=100\times1.03=103
$$

Valeur terminale :

$$
TV_5=\frac{103}{9\%-3\%} =171.67\text{ milliards de dollars}
$$

Notez que ces 171,67 milliards de dollars correspondent à la valeur à la fin de la cinquième année et doivent encore être actualisés pour revenir à aujourd'hui.

Cela explique aussi pourquoi la valorisation DCF de nombreuses entreprises technologiques est extrêmement sensible au taux de croissance à long terme.

Si la majeure partie de la valeur d'une entreprise provient de la Terminal Value, alors même une variation d'un seul point de pourcentage du taux de croissance à long terme peut entraîner une très forte variation de la valorisation finale.

Il faut noter que le taux de croissance perpétuelle doit être inférieur au taux d'actualisation et doit être compatible avec les conditions de croissance économique à long terme d'une entreprise arrivée à maturité.

## III. FCF : la méthode de valorisation par les flux de trésorerie disponibles

C'est la partie que je considère comme la plus digne d'un examen approfondi.

Car le chiffre d'affaires et le bénéfice net ne sont pas égaux à la trésorerie réellement créée par l'entreprise.

Le bénéfice d'une entreprise peut être très beau, mais si elle doit investir en continu des sommes importantes en capital pour maintenir sa croissance, la trésorerie réellement disponible pour rémunérer les actionnaires peut être bien inférieure au bénéfice net.

### 1. Qu'est-ce que le Free Cash Flow ?

Free Cash Flow, en abrégé FCF, flux de trésorerie disponibles.

En termes simples :

**La trésorerie qui reste à l'entreprise après qu'elle a maintenu son activité normale et réalisé les réinvestissements en capital nécessaires.**

Une formule simplifiée couramment utilisée est :

$$
FCF=CFO-CapEx
$$

Où :

- CFO : Cash Flow from Operations, flux de trésorerie d'exploitation.
- CapEx : Capital Expenditures, dépenses d'investissement.

Par exemple :

| Poste           | Montant    |
| -------------- | ------- |
| Chiffre d'affaires       | $1,000M |
| Bénéfice net         | $200M   |
| Flux de trésorerie d'exploitation CFO | $300M   |
| Dépenses d'investissement CapEx | $100M   |
| Flux de trésorerie disponibles FCF | $200M   |

Bien que le bénéfice net de cette entreprise soit de 200 millions de dollars, le flux de trésorerie disponible réellement restant est également de 200 millions de dollars.

Si les dépenses d'investissement passent à 250 millions de dollars, même si le bénéfice ne change pas, le flux de trésorerie disponible tombera à 50 millions de dollars.

Cela montre que la croissance du bénéfice et la croissance de la trésorerie ne coïncident pas toujours.

### 2. FCFF et FCFE : deux concepts faciles à confondre

La valorisation par les flux de trésorerie disponibles prend deux formes principales :

|              | FCFF                   | FCFE                     |
| ------------ | ---------------------- | ------------------------ |
| Nom complet         | Free Cash Flow to Firm | Free Cash Flow to Equity |
| Attribution de la trésorerie     | Tous les apporteurs de capitaux         | Actionnaires ordinaires               |
| Déduction des intérêts | Non déduits                 | Intérêts de la dette pris en compte           |
| Taux d'actualisation       | WACC                   | Cost of Equity           |
| Résultat final     | Enterprise Value       | Equity Value             |

**FCFF : flux de trésorerie disponibles de l'entreprise**

Il mesure la trésorerie que l'entreprise peut fournir aux créanciers et aux actionnaires après avoir payé les coûts d'exploitation, les impôts et les réinvestissements nécessaires.

Formule couramment utilisée :

$$
FCFF=EBIT(1-T)+D\&A-CapEx-\Delta NWC
$$

Où :

- EBIT : bénéfice avant intérêts et impôts.
- T : taux d'imposition effectif.
- D&A : amortissements et dépréciations.
- CapEx : dépenses d'investissement.
- ΔNWC : augmentation du besoin en fonds de roulement.

**FCFE : flux de trésorerie disponibles pour les actionnaires**

Il mesure la trésorerie réellement attribuable aux actionnaires après déduction des flux liés à la dette.

$$
FCFE=FCFF-Interest(1-T)+Net\ Borrowing
$$

On peut aussi partir du flux de trésorerie d'exploitation :

$$
FCFE=CFO-CapEx+Net\ Borrowing
$$

Les deux méthodes peuvent être utilisées, mais il faut garantir la cohérence du traitement des postes comptables et des postes de financement.

### 3. Pourquoi actualiser le FCFF avec le WACC ?

WACC signifie Weighted Average Cost of Capital, coût moyen pondéré du capital.

Les sources de financement d'une entreprise comprennent généralement :

- Equity : financement par capitaux propres.
- Debt : financement par la dette.

Les deux ont leur propre coût du capital.

Le WACC est le coût global de financement calculé en pondérant selon la structure du capital :

$$
WACC= \frac{E}{D+E}R_e+ \frac{D}{D+E}R_d(1-T)
$$

Où :

- E : valeur de marché des capitaux propres.
- D : valeur de marché de la dette.
- Re : coût des capitaux propres.
- Rd : coût de la dette.
- T : taux d'imposition.

Prenons un exemple :

Supposons que la structure du capital de l'entreprise soit de 80 % de capitaux propres et 20 % de dette, que le coût des capitaux propres soit de 10 %, le coût de la dette de 5 % et le taux d'imposition de 25 %.

$$
WACC=80\%\times10\%+ 20\%\times5\%\times(1-25\%)
$$

$$
WACC=8.75\%
$$

Cela signifie que le coût global du capital de l'entreprise est d'environ 8,75 %.

Pourquoi est-ce important ?

Parce que la trésorerie créée par l'entreprise doit satisfaire simultanément les exigences de rendement du capital des créanciers et des actionnaires.

Donc :

- Le FCFF doit être actualisé avec le WACC.
- Le FCFE doit être actualisé avec le coût des capitaux propres.

On ne peut pas les mélanger.

### 4. De l'Enterprise Value à la valeur par action

Cette étape est très cruciale, et c'est aussi un point que beaucoup de débutants ont tendance à négliger.

Ce que l'on obtient en actualisant le FCFF est l'Enterprise Value (EV), et non la capitalisation boursière.

Le processus de calcul complet :

$$
EV=PV(FCFF)
$$

$$
Equity\ Value=EV-Net\ Debt
$$

Ensuite :

$$
Price\ Per\ Share= \frac{Equity\ Value}{Diluted\ Shares}
$$

Ici, Net Debt désigne généralement la dette portant intérêt moins la trésorerie et les équivalents de trésorerie, avec, selon le cas, des ajustements pour les intérêts minoritaires, les actions préférentielles et les autres actifs non opérationnels.

Prenons un exemple :

| Poste         | Montant  |
| ------------ | ----- |
| Valeur d'entreprise EV  | $500B |
| Dette portant intérêt     | $80B  |
| Trésorerie         | $30B  |
| Dette nette       | $50B  |
| Valeur des capitaux propres       | $450B  |
| Nombre total d'actions diluées | 10B   |
| Valeur intrinsèque par action | $45   |

Ainsi, même si l'EV d'une entreprise est de 500 milliards de dollars, cela ne signifie pas que ses actionnaires ordinaires détiennent 500 milliards de dollars de capitaux propres.

## IV. Autres méthodes courantes de valorisation des actions

Le DCF et le FCF sont des méthodes importantes pour estimer la valeur intrinsèque, mais d'autres modèles sont également utilisés dans la pratique de l'investissement.

### 1. DDM — Dividend Discount Model

Modèle d'actualisation des dividendes.

La logique centrale est la suivante : la valeur d'une action est égale à la valeur actuelle de tous les dividendes futurs.

$$
P_0=\sum_{t=1}^{\infty} \frac{D_t}{(1+r)^t}
$$

Le plus courant est le Gordon Growth Model :

$$
P_0=\frac{D_1}{r-g}
$$

Convient aux entreprises dont la politique de dividendes est relativement stable, comme les banques, les assurances et les services publics.

Mais pour les entreprises de croissance comme Microsoft ou Nvidia, qui privilégient les rachats d'actions et le réinvestissement continu, le DDM ne parvient souvent pas à refléter pleinement la valeur créée par l'entreprise.

### 2. P/E — Price to Earnings

Ratio cours/bénéfices.

$$
PE=\frac{Price}{EPS}
$$

Par exemple :

Une entreprise a un cours de 200 dollars et un EPS de 5 dollars :

$$
PE=40
$$

Cela signifie que les investisseurs sont prêts à payer 40 dollars pour chaque dollar de bénéfice annuel.

Inversement, l'Earnings Yield :

$$
Earnings\ Yield=\frac{1}{PE}
$$

Un PE de 40 correspond à un rendement des bénéfices de 2,5 %.

L'avantage du PE est sa simplicité et son caractère intuitif ; son inconvénient est que le bénéfice net est influencé par le traitement comptable, la structure du capital, le taux d'imposition et les fluctuations cycliques.

### 3. EV/EBITDA

Ratio entre la valeur d'entreprise et le résultat avant intérêts, impôts, dépréciation et amortissement.

$$
EV/EBITDA=\frac{Enterprise\ Value}{EBITDA}
$$

Cet indicateur est particulièrement adapté à la comparaison d'entreprises ayant des structures de capital différentes.

Mais l'EBITDA n'est pas égal au flux de trésorerie disponible, car il ne déduit pas les dépenses d'investissement, les besoins en fonds de roulement et les impôts.

Pour les entreprises technologiques qui doivent construire en continu des centres de données à grande échelle, se fier uniquement à l'EBITDA peut surestimer leur capacité réelle à générer des liquidités.

### 4. P/S — Price to Sales

Ratio cours/chiffre d'affaires.

$$
P/S=\frac{Market\ Cap}{Revenue}
$$

Souvent utilisé pour :

- Les entreprises de croissance qui ne sont pas encore rentables.
- Les entreprises logicielles à forte croissance.
- Les jeunes entreprises d'IA.

Par exemple, une entreprise réalise un chiffre d'affaires annuel de 10 milliards de dollars et a une capitalisation boursière de 200 milliards de dollars ; son P/S est alors de 20.

Mais il faut en outre tenir compte de la marge brute, de la rentabilité future et du taux de conversion en flux de trésorerie.

Avec un même ratio de 20 fois le chiffre d'affaires, une entreprise avec une marge brute de 80 % et une entreprise avec une marge brute de 20 % ont une valeur économique totalement différente.

### 5. P/B — Price to Book

Ratio cours/valeur comptable.

$$
P/B=\frac{Market\ Cap}{Book\ Value}
$$

Convient aux banques, aux assurances et aux entreprises dont le bilan a un impact important sur la valeur de l'entreprise.

Mais pour les entreprises technologiques qui créent beaucoup de valeur grâce à leur marque, à leurs logiciels, à leurs brevets et à leur accumulation technologique, l'actif net comptable ne reflète souvent pas suffisamment la valeur économique réelle.

### 6. Asset-Based Valuation

Valorisation basée sur les actifs.

$$
Equity\ Value=Fair\ Value\ of\ Assets-Liabilities
$$

Souvent utilisé pour :

- Les sociétés immobilières.
- Les sociétés de portefeuille.
- Les entreprises du secteur des ressources.
- Les entreprises en phase de restructuration ou de liquidation.

## V. Pourquoi la valorisation d’une même entreprise change-t-elle constamment ?

Les modèles de valorisation ne sont que des outils mathématiques ; ce qui détermine réellement la valorisation, ce sont les paramètres d’entrée.

Je pense que quatre variables sont particulièrement importantes.

### 1. Revenue Growth — Croissance du chiffre d’affaires

Plus une entreprise fait croître son chiffre d’affaires futur rapidement, plus elle a généralement la possibilité de générer davantage de flux de trésorerie.

Mais la croissance n’implique pas nécessairement une augmentation de la valeur.

Si l’entreprise investit continuellement des montants importants de capital pour réaliser sa croissance et que le rendement du capital est inférieur au coût du capital, alors la croissance peut au contraire nuire à la valeur pour les actionnaires.

### 2. Profit Margin — Marge bénéficiaire

La croissance du chiffre d’affaires doit finalement se transformer en bénéfices.

Par exemple, deux entreprises atteignent toutes deux un chiffre d’affaires futur de 100 milliards de dollars :

- La société A a une marge bénéficiaire nette de 30 %, soit un bénéfice net de 30 milliards de dollars.
- La société B a une marge bénéficiaire nette de 10 %, soit un bénéfice net de 10 milliards de dollars.

Même avec un chiffre d’affaires identique, la valeur économique peut présenter des différences considérables.

### 3. Discount Rate — Taux d’actualisation

C’est l’un des points de liaison les plus importants entre la macroéconomie et la valorisation des actions.

Une hausse du taux sans risque et un élargissement de la prime de risque augmentent généralement le taux d’actualisation, ce qui réduit la valeur actuelle des flux de trésorerie futurs.

À l’inverse, si les taux d’intérêt baissent et que la prime de risque se resserre, la valeur actuelle des flux de trésorerie éloignés augmente généralement.

C’est aussi pourquoi les actions technologiques de croissance à long terme sont souvent particulièrement sensibles aux variations des taux d’intérêt.

### 4. Terminal Growth Rate — Taux de croissance perpétuelle

Le taux de croissance à long terme a un impact très important sur le DCF.

Supposons qu’une entreprise ait un taux d’actualisation à long terme de 9 % :

| Taux de croissance perpétuelle | Multiple de valeur terminale $$1/(r-g)$$ |
| ---------- | -------------------- |
| 2%         | 14.29x               |
| 3%         | 16.67x               |
| 4%         | 20.00x               |
| 5%         | 25.00x               |

On peut voir que chaque augmentation de 1 point de pourcentage du taux de croissance perpétuelle peut entraîner une forte hausse de la valeur terminale.

Il ne faut donc pas augmenter arbitrairement le taux de croissance perpétuelle pour obtenir le cours de l’action que l’on souhaite.

## VI. Exemple des entreprises technologiques d’IA : pourquoi les modèles de valorisation traditionnels deviennent-ils facilement inopérants ?

C’est la partie que je considère comme la plus digne d’être étudiée en lien avec le marché boursier américain actuel.

Prenons NVIDIA, Microsoft et Google : ce sont toutes des géants technologiques, mais leurs modèles économiques et leurs logiques de valorisation présentent de grandes différences.

**NVIDIA : croissance rapide et dépenses d’investissement cycliques**

Les variables clés sont la demande de GPU, les CAPEX des centres de données, les marges brutes, le paysage concurrentiel et le retour sur investissement des clients. Il faut étudier simultanément la durabilité de la croissance et le cycle industriel.

**Microsoft : activité mature et réinvestissement dans l’IA**

L’activité cloud, les abonnements logiciels, la monétisation de l’IA et les dépenses d’investissement massives déterminent ensemble les flux de trésorerie disponibles futurs.

**Alphabet : vache à lait et options sur de nouvelles activités**

La publicité sur les moteurs de recherche fournit des flux de trésorerie matures, l’activité cloud et l’IA apportent des opportunités de croissance, tout en nécessitant d’évaluer l’impact potentiel de l’IA sur le modèle économique traditionnel de la recherche.

Pour ces entreprises, je n’utiliserais pas un seul modèle de valorisation.

Une approche plus raisonnable consiste à :

1. Utiliser le DCF pour estimer la valeur intrinsèque à long terme.
2. Utiliser le P/E et l’EV/EBITDA pour comparer avec la valorisation de marché.
3. Utiliser la somme des parties (SOTP) pour estimer séparément les différentes activités.
4. Utiliser l’analyse de scénarios pour évaluer les différentes possibilités concernant la croissance de l’IA, les CAPEX et les marges bénéficiaires.

En particulier pour les entreprises d’IA, il convient de distinguer :

- La croissance du chiffre d’affaires générée par les CAPEX liés à l’IA.
- Le réinvestissement nécessaire aux CAPEX liés à l’IA.
- Les coûts d’amortissement et de maintenance des infrastructures d’IA.
- La part de flux de trésorerie disponibles que l’IA peut finalement convertir.

**La croissance du chiffre d’affaires n’est pas une création de valeur ; seul un rendement des investissements supérieur au coût du capital crée réellement de la valeur pour les actionnaires.**

## VII. L’outil le plus important de la valorisation : l’analyse de sensibilité

Je pense qu'un investisseur professionnel ne devrait pas donner un seul prix cible à une entreprise.

Il devrait établir un Bull Case, un Base Case et un Bear Case.

Par exemple, supposons que la valorisation d'une entreprise technologique dépende principalement du taux de croissance des flux de trésorerie disponibles sur les cinq prochaines années et du taux d'actualisation.

Nous pouvons construire une matrice de valorisation à deux dimensions :

- Axe horizontal : taux de croissance futur des FCF.
- Axe vertical : taux d'actualisation.
- Résultat : valeur intrinsèque par action.

On peut ainsi voir si la valorisation de l'entreprise est plus sensible à la croissance ou aux taux d'intérêt.

En particulier dans les actions liées à l'IA, un prix cible unique masque souvent d'énormes erreurs de prévision.

## VIII. Enfin : valorisation et attentes

Il existe un problème souvent négligé dans la valorisation des actions :

**Même si vous jugez avec précision la direction de développement à long terme d'une entreprise, cela ne signifie pas que vous obtiendrez un bon rendement sur investissement.**

Supposons :

- La valeur intrinsèque d'une entreprise aujourd'hui est de 100 dollars.
- Vous achetez à 150 dollars.
- Cinq ans plus tard, la valeur intrinsèque de l'entreprise atteint 200 dollars.

Bien que la valeur de l'entreprise ait doublé, votre rendement sur investissement n'est que d'environ 33,3 %, soit un rendement annualisé d'environ 5,9 % sur cinq ans.

Par conséquent, ce que l'investisseur doit réellement étudier, ce sont trois questions :

1. **Business Quality :** L'entreprise pourra-t-elle continuer à générer des flux de trésorerie à l'avenir ?
2. **Intrinsic Value :** Combien valent aujourd'hui, après actualisation, ces flux de trésorerie futurs ?
3. **Margin of Safety :** Le cours actuel de l'action laisse-t-il une marge de sécurité suffisante pour les erreurs de prévision ?

Dans le cadre d'investissement de Buffett et Munger, la qualité de l'entreprise et le prix d'achat doivent toujours être considérés conjointement.

**A stock is worth the present value of all the cash it will ever generate for its owners.**

La valeur à long terme d'une action dépend en fin de compte de la quantité de liquidités qu'elle peut créer pour ses propriétaires, et de ce que valent ces liquidités aujourd'hui.
