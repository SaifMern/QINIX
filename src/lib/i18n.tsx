import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type LangCode = "en" | "de" | "es" | "fr" | "it" | "pt" | "nl" | "sv" | "ja" | "zh";

type TranslationRow = Record<Exclude<LangCode, "en">, string>;

export const LANGUAGES: { code: LangCode; label: string; short: string }[] = [
  { code: "en", label: "English", short: "EN" },
  { code: "de", label: "Deutsch", short: "DE" },
  { code: "es", label: "Español", short: "ES" },
  { code: "fr", label: "Français", short: "FR" },
  { code: "it", label: "Italiano", short: "IT" },
  { code: "pt", label: "Português", short: "PT" },
  { code: "nl", label: "Nederlands", short: "NL" },
  { code: "sv", label: "Svenska", short: "SV" },
  { code: "ja", label: "日本語", short: "JA" },
  { code: "zh", label: "中文", short: "ZH" },
];

const STORAGE_KEY = "qinix.lang";
const NON_ENGLISH_LANGUAGES = LANGUAGES.map(({ code }) => code).filter(
  (code): code is Exclude<LangCode, "en"> => code !== "en",
);

const row = (
  de: string,
  es: string,
  fr: string,
  it: string,
  pt: string,
  nl: string,
  sv: string,
  ja: string,
  zh: string,
): TranslationRow => ({ de, es, fr, it, pt, nl, sv, ja, zh });

/**
 * Local phrase catalogue. It is intentionally bundled with the application:
 * no translation script, remote API, cookie, iframe, or third-party runtime is used.
 */
const PHRASES: Record<string, TranslationRow> = {
  "Ad compliance,": row("Anzeigen-Compliance,", "Cumplimiento publicitario,", "Conformité publicitaire,", "Conformità pubblicitaria,", "Conformidade de anúncios,", "Advertentiecompliance,", "Annonsregelefterlevnad,", "広告コンプライアンス、", "广告合规，"),
  "engineered": row("entwickelt", "diseñado", "conçue", "progettata", "desenvolvida", "ontwikkeld", "konstruerad", "設計", "精心打造"),
  "iGaming speed.": row("mit iGaming-Geschwindigkeit.", "a la velocidad de iGaming.", "à la vitesse de l’iGaming.", "alla velocità dell’iGaming.", "na velocidade do iGaming.", "op iGaming-snelheid.", "för iGaming-hastighet.", "iGamingのスピードで。", "匹配iGaming的速度。"),
  "QINIX is the compliance review workflow platform for iGaming operators. Standardize approvals across every territory, keep a full audit trail, and give your team back the 70+ hours a month lost to manual review.": row("QINIX ist die Plattform für Compliance-Prüfabläufe von iGaming-Betreibern. Standardisieren Sie Freigaben in allen Gebieten, führen Sie einen vollständigen Audit-Trail und geben Sie Ihrem Team die mehr als 70 Stunden pro Monat zurück, die durch manuelle Prüfungen verloren gehen.", "QINIX es la plataforma de flujo de revisión de cumplimiento para operadores de iGaming. Estandarice las aprobaciones en todos los territorios, mantenga un registro de auditoría completo y devuelva a su equipo las más de 70 horas mensuales que se pierden en revisiones manuales.", "QINIX est la plateforme de workflow de révision de conformité pour les opérateurs iGaming. Standardisez les validations dans chaque territoire, conservez une piste d’audit complète et rendez à votre équipe les plus de 70 heures perdues chaque mois en révisions manuelles.", "QINIX è la piattaforma per il flusso di revisione della conformità degli operatori iGaming. Standardizza le approvazioni in ogni territorio, conserva una traccia di audit completa e restituisci al team le oltre 70 ore mensili perse nelle revisioni manuali.", "QINIX é a plataforma de fluxo de revisão de conformidade para operadores de iGaming. Padronize aprovações em todos os territórios, mantenha uma trilha de auditoria completa e devolva à equipe as mais de 70 horas mensais perdidas em revisões manuais.", "QINIX is het workflowplatform voor compliancebeoordeling van iGaming-exploitanten. Standaardiseer goedkeuringen in elk gebied, behoud een volledig auditspoor en geef uw team de meer dan 70 uur per maand terug die verloren gaan aan handmatige beoordeling.", "QINIX är plattformen för arbetsflöden för regelefterlevnadsgranskning hos iGaming-operatörer. Standardisera godkännanden i alla territorier, behåll en fullständig granskningslogg och ge teamet tillbaka de över 70 timmar per månad som går förlorade till manuell granskning.", "QINIXは、iGaming事業者向けのコンプライアンス審査ワークフロープラットフォームです。すべての地域で承認を標準化し、完全な監査証跡を維持し、手作業の審査で毎月失われる70時間以上をチームに取り戻します。", "QINIX是面向iGaming运营商的合规审核工作流平台。统一各地区的审批流程，保留完整审计记录，并为团队节省每月因人工审核损失的70多个小时。"),
  "Trusted stack for regulated marketing": row("Vertrauenswürdiger Stack für reguliertes Marketing", "Tecnología confiable para marketing regulado", "Une technologie fiable pour le marketing réglementé", "Tecnologia affidabile per il marketing regolamentato", "Tecnologia confiável para marketing regulamentado", "Betrouwbare technologie voor gereguleerde marketing", "Betrodd teknik för reglerad marknadsföring", "規制対象マーケティングのための信頼できる基盤", "受监管营销的可信技术栈"),
  "Intelligence layer": row("Intelligenzebene", "Capa de inteligencia", "Couche d’intelligence", "Livello di intelligence", "Camada de inteligência", "Intelligentielaag", "Intelligenslager", "インテリジェンス層", "智能层"),
  "machine-read": row("maschinenlesbar", "lectura automática", "lecture automatique", "lettura automatica", "leitura automática", "machineleesbaar", "maskinläst", "機械読取", "机器读取"),
  "QINIX reads creative against your territory-scoped knowledge base in milliseconds. Reviewers open a triage score with citations, not a blank document.": row("QINIX prüft Werbemittel in Millisekunden anhand Ihrer gebietsspezifischen Wissensdatenbank. Prüfer öffnen eine Triage-Bewertung mit Quellenangaben statt eines leeren Dokuments.", "QINIX contrasta las creatividades con su base de conocimientos por territorio en milisegundos. Los revisores abren una puntuación de triaje con citas, no un documento en blanco.", "QINIX analyse les créations en quelques millisecondes par rapport à votre base de connaissances propre à chaque territoire. Les réviseurs ouvrent un score de triage avec des citations, et non un document vierge.", "QINIX verifica le creatività in millisecondi rispetto alla base di conoscenza specifica per territorio. I revisori aprono un punteggio di triage con citazioni, non un documento vuoto.", "O QINIX verifica os criativos em milissegundos com base no conhecimento específico de cada território. Os revisores abrem uma pontuação de triagem com citações, não um documento em branco.", "QINIX toetst creatief materiaal binnen milliseconden aan uw gebiedsspecifieke kennisbank. Beoordelaars openen een triagescore met bronverwijzingen, niet een leeg document.", "QINIX granskar material mot er territorieanpassade kunskapsbas på millisekunder. Granskare öppnar en triagepoäng med källhänvisningar, inte ett tomt dokument.", "QINIXは、地域別のナレッジベースに照らしてクリエイティブを数ミリ秒で確認します。審査担当者は空白の文書ではなく、引用付きのトリアージスコアを開きます。", "QINIX会在毫秒内依据各地区知识库审核创意内容。审核人员看到的是带引用依据的分级评分，而不是空白文档。"),
  "Manual ad review is quietly draining your team.": row("Manuelle Anzeigenprüfung belastet Ihr Team unbemerkt.", "La revisión manual de anuncios está agotando silenciosamente a su equipo.", "La révision manuelle des publicités épuise discrètement votre équipe.", "La revisione manuale degli annunci sta sottraendo silenziosamente risorse al team.", "A revisão manual de anúncios está consumindo silenciosamente sua equipe.", "Handmatige advertentiebeoordeling put uw team ongemerkt uit.", "Manuell annonsgranskning dränerar i tysthet ert team.", "手作業の広告審査が、気づかないうちにチームを消耗させています。", "人工广告审核正在悄然消耗您的团队。"),
  "Every iGaming marketing team we speak to lives the same story. QINIX turns it into a controlled, measurable workflow.": row("Jedes iGaming-Marketingteam, mit dem wir sprechen, kennt dieselbe Geschichte. QINIX verwandelt sie in einen kontrollierten, messbaren Workflow.", "Todos los equipos de marketing de iGaming con los que hablamos viven la misma historia. QINIX la convierte en un flujo controlado y medible.", "Toutes les équipes marketing iGaming avec lesquelles nous échangeons vivent la même situation. QINIX la transforme en un workflow contrôlé et mesurable.", "Ogni team marketing iGaming con cui parliamo vive la stessa situazione. QINIX la trasforma in un flusso controllato e misurabile.", "Toda equipe de marketing de iGaming com quem falamos vive a mesma história. O QINIX a transforma em um fluxo controlado e mensurável.", "Elk iGaming-marketingteam dat we spreken kent hetzelfde verhaal. QINIX maakt er een beheersbare, meetbare workflow van.", "Varje marknadsföringsteam inom iGaming vi talar med upplever samma sak. QINIX gör det till ett kontrollerat och mätbart arbetsflöde.", "私たちが話を聞くiGamingマーケティングチームは、どこも同じ課題を抱えています。QINIXはそれを管理可能で測定可能なワークフローに変えます。", "我们接触的每个iGaming营销团队都面临同样的问题。QINIX将其转化为可控、可衡量的工作流。"),
  "A single surface for": row("Eine zentrale Oberfläche für", "Una sola interfaz para", "Une interface unique pour", "Un’unica superficie per", "Uma única interface para", "Eén centrale omgeving voor", "En enda yta för", "ひとつの画面で", "一个统一界面覆盖"),
  "compliance, marketing and legal.": row("Compliance, Marketing und Recht.", "cumplimiento, marketing y asuntos legales.", "la conformité, le marketing et le juridique.", "conformità, marketing e area legale.", "conformidade, marketing e jurídico.", "compliance, marketing en juridische zaken.", "regelefterlevnad, marknadsföring och juridik.", "コンプライアンス、マーケティング、法務を。", "合规、营销与法务。"),
  "Every ad in one queue. Every territory scored. Every decision documented — grounded in the regulator's own words.": row("Jede Anzeige in einer Warteschlange. Jedes Gebiet bewertet. Jede Entscheidung dokumentiert — auf Grundlage der Worte der Regulierungsbehörde.", "Todos los anuncios en una cola. Todos los territorios puntuados. Todas las decisiones documentadas, basadas en las propias palabras del regulador.", "Chaque publicité dans une seule file. Chaque territoire évalué. Chaque décision documentée — fondée sur les propres termes du régulateur.", "Ogni annuncio in un’unica coda. Ogni territorio valutato. Ogni decisione documentata, basata sulle parole del regolatore.", "Todos os anúncios em uma fila. Todos os territórios pontuados. Todas as decisões documentadas — fundamentadas nas próprias palavras do regulador.", "Elke advertentie in één wachtrij. Elk gebied beoordeeld. Elke beslissing gedocumenteerd — onderbouwd met de woorden van de toezichthouder.", "Varje annons i en kö. Varje territorium poängsatt. Varje beslut dokumenterat — grundat i tillsynsmyndighetens egna ord.", "すべての広告をひとつのキューに。すべての地域を採点。すべての判断を規制当局の原文に基づいて記録します。", "所有广告进入同一队列，每个地区均有评分，每项决策都有记录，并以监管机构原文为依据。"),
  "From brief to approved ad — as a single, auditable workflow.": row("Vom Briefing bis zur freigegebenen Anzeige — als ein einziger auditierbarer Workflow.", "Del briefing al anuncio aprobado, en un único flujo auditable.", "Du brief à la publicité approuvée — dans un workflow unique et auditable.", "Dal brief all’annuncio approvato, in un unico flusso verificabile.", "Do briefing ao anúncio aprovado — em um único fluxo auditável.", "Van briefing tot goedgekeurde advertentie — in één controleerbare workflow.", "Från brief till godkänd annons — som ett enda granskningsbart arbetsflöde.", "ブリーフから承認済み広告までを、ひとつの監査可能なワークフローで。", "从需求简报到广告获批，全部纳入单一、可审计的工作流。"),
  "Five stages, one system of record. Compliance stays in control, marketing keeps its velocity, operators get the audit trail regulators expect.": row("Fünf Phasen, ein führendes System. Compliance behält die Kontrolle, Marketing bleibt schnell und Betreiber erhalten den von Regulierern erwarteten Audit-Trail.", "Cinco etapas, un único sistema de registro. Cumplimiento mantiene el control, marketing conserva su velocidad y los operadores obtienen el registro de auditoría que esperan los reguladores.", "Cinq étapes, un seul système de référence. La conformité garde le contrôle, le marketing conserve sa vitesse et les opérateurs disposent de la piste d’audit attendue par les régulateurs.", "Cinque fasi, un unico sistema di riferimento. La conformità mantiene il controllo, il marketing conserva la velocità e gli operatori ottengono la traccia di audit richiesta dai regolatori.", "Cinco etapas, um único sistema de registro. A conformidade mantém o controle, o marketing preserva a velocidade e os operadores obtêm a trilha de auditoria esperada pelos reguladores.", "Vijf fasen, één registratiesysteem. Compliance houdt de controle, marketing behoudt snelheid en exploitanten krijgen het auditspoor dat toezichthouders verwachten.", "Fem steg, ett gemensamt registersystem. Regelefterlevnad behåller kontrollen, marknadsföringen håller tempot och operatörerna får den granskningslogg som tillsynsmyndigheter förväntar sig.", "5つの段階を、ひとつの記録システムで。コンプライアンスは管理を維持し、マーケティングは速度を保ち、事業者は規制当局が求める監査証跡を得られます。", "五个阶段，一个记录系统。合规团队保持控制，营销团队维持效率，运营商获得监管机构所期望的审计记录。"),
  "who approved what, when, and why": row("wer was wann und warum freigegeben hat", "quién aprobó qué, cuándo y por qué", "qui a approuvé quoi, quand et pourquoi", "chi ha approvato cosa, quando e perché", "quem aprovou o quê, quando e por quê", "wie wat wanneer en waarom heeft goedgekeurd", "vem som godkände vad, när och varför", "誰が、何を、いつ、なぜ承認したか", "谁在何时因何原因批准了什么"),
  "— you already know.": row("— wissen Sie bereits.", "— ya lo sabe.", "— vous le savez déjà.", "— lo sai già.", "— você já sabe.", "— weet u al.", "— vet ni redan.", "— すでに把握できます。", "— 您已经一目了然。"),
  "Every submission, comment, decision and version — timestamped, attributed, immutable. The audit trail is the product, not an afterthought.": row("Jede Einreichung, jeder Kommentar, jede Entscheidung und jede Version — mit Zeitstempel, Zuordnung und unveränderlich. Der Audit-Trail ist das Produkt, kein nachträglicher Zusatz.", "Cada envío, comentario, decisión y versión: con marca de tiempo, atribución e inmutables. El registro de auditoría es el producto, no una ocurrencia tardía.", "Chaque soumission, commentaire, décision et version — horodatés, attribués et immuables. La piste d’audit est le produit, pas un ajout ultérieur.", "Ogni invio, commento, decisione e versione — con data e ora, attribuzione e immutabilità. La traccia di audit è il prodotto, non un’aggiunta successiva.", "Cada envio, comentário, decisão e versão — com data e hora, autoria e imutabilidade. A trilha de auditoria é o produto, não um detalhe posterior.", "Elke inzending, opmerking, beslissing en versie — voorzien van tijdstempel, herleidbaar en onveranderlijk. Het auditspoor is het product, geen bijzaak.", "Varje inlämning, kommentar, beslut och version — tidsstämplad, hänförd och oföränderlig. Granskningsloggen är produkten, inte en eftertanke.", "すべての提出、コメント、判断、バージョンにタイムスタンプと担当者を記録し、改ざんできない形で保存します。監査証跡は後付けではなく、製品そのものです。", "每次提交、评论、决策和版本都带有时间戳、责任归属且不可篡改。审计记录不是附加功能，而是产品本身。"),
  "Measurable results, not marketing promises.": row("Messbare Ergebnisse statt Marketingversprechen.", "Resultados medibles, no promesas de marketing.", "Des résultats mesurables, pas des promesses marketing.", "Risultati misurabili, non promesse di marketing.", "Resultados mensuráveis, não promessas de marketing.", "Meetbare resultaten, geen marketingbeloften.", "Mätbara resultat, inte marknadsföringslöften.", "マーケティングの約束ではなく、測定可能な成果を。", "可衡量的成果，而非营销承诺。"),
  "Trusted by compliance and marketing leads.": row("Vertraut von Compliance- und Marketingleitern.", "La elección de responsables de cumplimiento y marketing.", "Adopté par les responsables conformité et marketing.", "Scelto dai responsabili di conformità e marketing.", "Confiado por líderes de conformidade e marketing.", "Vertrouwd door compliance- en marketingleiders.", "Betrott av ledare inom regelefterlevnad och marknadsföring.", "コンプライアンスとマーケティングの責任者から信頼されています。", "深受合规与营销负责人信赖。"),
  "Questions compliance teams ask first.": row("Fragen, die Compliance-Teams zuerst stellen.", "Las primeras preguntas de los equipos de cumplimiento.", "Les premières questions posées par les équipes conformité.", "Le prime domande dei team di conformità.", "As primeiras perguntas das equipes de conformidade.", "Vragen die complianceteams als eerste stellen.", "Frågor som regelefterlevnadsteam ställer först.", "コンプライアンスチームが最初に尋ねる質問。", "合规团队最先提出的问题。"),
  "Book a working session": row("Arbeitssitzung buchen", "Reservar una sesión de trabajo", "Réserver une session de travail", "Prenota una sessione operativa", "Agendar uma sessão de trabalho", "Boek een werksessie", "Boka en arbetssession", "ワーキングセッションを予約", "预约工作演示"),
  "See it work on your ad copy in 15 minutes.": row("Sehen Sie in 15 Minuten, wie es mit Ihrem Anzeigentext funktioniert.", "Véalo funcionar con su texto publicitario en 15 minutos.", "Voyez-le fonctionner sur votre texte publicitaire en 15 minutes.", "Guardalo in azione sul tuo testo pubblicitario in 15 minuti.", "Veja-o funcionar com seu texto de anúncio em 15 minutos.", "Zie het binnen 15 minuten werken op uw advertentietekst.", "Se det fungera på er annonstext på 15 minuter.", "15分で実際の広告コピーへの効果をご覧ください。", "用15分钟查看它如何处理您的广告文案。"),
  "Bring a real ad. We'll show you the review collapse from days to minutes, live, on a 15-minute call with your team.": row("Bringen Sie eine echte Anzeige mit. In einem 15-minütigen Live-Termin mit Ihrem Team zeigen wir, wie die Prüfung von Tagen auf Minuten schrumpft.", "Traiga un anuncio real. En una llamada en vivo de 15 minutos con su equipo le mostraremos cómo la revisión pasa de días a minutos.", "Apportez une vraie publicité. Lors d’un appel en direct de 15 minutes avec votre équipe, nous vous montrerons comment la révision passe de plusieurs jours à quelques minutes.", "Porta un annuncio reale. In una chiamata dal vivo di 15 minuti con il tuo team mostreremo come la revisione passa da giorni a minuti.", "Traga um anúncio real. Em uma chamada ao vivo de 15 minutos com sua equipe, mostraremos como a revisão cai de dias para minutos.", "Neem een echte advertentie mee. Tijdens een livegesprek van 15 minuten met uw team laten we zien hoe de beoordeling van dagen naar minuten gaat.", "Ta med en riktig annons. Under ett 15-minuters livesamtal med ert team visar vi hur granskningen går från dagar till minuter.", "実際の広告をご用意ください。チームとの15分間のライブ通話で、審査が数日から数分に短縮される様子をお見せします。", "带上一则真实广告。我们将在与您团队进行的15分钟实时通话中，展示审核如何从数天缩短到数分钟。"),
  "Compliance review workflow platform for iGaming marketing teams. Serious technology for regulated operators.": row("Plattform für Compliance-Prüfabläufe von iGaming-Marketingteams. Leistungsfähige Technologie für regulierte Betreiber.", "Plataforma de flujo de revisión de cumplimiento para equipos de marketing de iGaming. Tecnología sólida para operadores regulados.", "Plateforme de workflow de révision de conformité pour les équipes marketing iGaming. Une technologie sérieuse pour les opérateurs réglementés.", "Piattaforma per il flusso di revisione della conformità dei team marketing iGaming. Tecnologia solida per operatori regolamentati.", "Plataforma de fluxo de revisão de conformidade para equipes de marketing de iGaming. Tecnologia robusta para operadores regulamentados.", "Workflowplatform voor compliancebeoordeling van iGaming-marketingteams. Serieuze technologie voor gereguleerde exploitanten.", "Arbetsflödesplattform för regelefterlevnadsgranskning för iGaming-marknadsföringsteam. Robust teknik för reglerade operatörer.", "iGamingマーケティングチーム向けのコンプライアンス審査ワークフロープラットフォーム。規制対象事業者のための本格的なテクノロジーです。", "面向iGaming营销团队的合规审核工作流平台，为受监管运营商提供可靠技术。"),
  "Welcome back": row("Willkommen zurück", "Bienvenido de nuevo", "Bon retour", "Bentornato", "Bem-vindo de volta", "Welkom terug", "Välkommen tillbaka", "おかえりなさい", "欢迎回来"),
  "Sign in to continue to your dashboard": row("Melden Sie sich an, um zu Ihrem Dashboard zu gelangen", "Inicie sesión para continuar a su panel", "Connectez-vous pour accéder à votre tableau de bord", "Accedi per continuare alla dashboard", "Entre para continuar ao seu painel", "Log in om door te gaan naar uw dashboard", "Logga in för att fortsätta till instrumentpanelen", "ダッシュボードに進むにはサインインしてください", "登录以继续进入仪表板"),
  "Don't have an account yet?": row("Sie haben noch kein Konto?", "¿Aún no tiene una cuenta?", "Vous n’avez pas encore de compte ?", "Non hai ancora un account?", "Ainda não tem uma conta?", "Nog geen account?", "Har du inget konto än?", "まだアカウントをお持ちではありませんか？", "还没有账户？"),
  "Book a demo": row("Demo buchen", "Reservar una demo", "Réserver une démo", "Prenota una demo", "Agendar uma demonstração", "Demo boeken", "Boka en demo", "デモを予約", "预约演示"),
  "Back to home": row("Zurück zur Startseite", "Volver al inicio", "Retour à l’accueil", "Torna alla home", "Voltar ao início", "Terug naar home", "Tillbaka till startsidan", "ホームに戻る", "返回首页"),
  "Simplify Your Compliance Journey": row("Vereinfachen Sie Ihren Compliance-Weg", "Simplifique su proceso de cumplimiento", "Simplifiez votre parcours de conformité", "Semplifica il tuo percorso di conformità", "Simplifique sua jornada de conformidade", "Vereenvoudig uw compliancetraject", "Förenkla er resa mot regelefterlevnad", "コンプライアンス業務をシンプルに", "简化您的合规流程"),
  "Join hundreds of companies streamlining their compliance workflows with AI-powered tools and team collaboration.": row("Schließen Sie sich Hunderten von Unternehmen an, die ihre Compliance-Workflows mit KI-gestützten Tools und Teamzusammenarbeit optimieren.", "Únase a cientos de empresas que optimizan sus flujos de cumplimiento con herramientas impulsadas por IA y colaboración en equipo.", "Rejoignez des centaines d’entreprises qui simplifient leurs workflows de conformité grâce à des outils basés sur l’IA et à la collaboration d’équipe.", "Unisciti a centinaia di aziende che semplificano i flussi di conformità con strumenti basati sull’IA e collaborazione di squadra.", "Junte-se a centenas de empresas que simplificam seus fluxos de conformidade com ferramentas de IA e colaboração em equipe.", "Sluit u aan bij honderden bedrijven die hun complianceworkflows stroomlijnen met AI-tools en teamsamenwerking.", "Anslut er till hundratals företag som effektiviserar sina arbetsflöden för regelefterlevnad med AI-verktyg och teamsamarbete.", "AI搭載ツールとチームコラボレーションでコンプライアンスワークフローを効率化する数百社の仲間に加わりましょう。", "加入数百家企业，借助人工智能工具和团队协作简化合规工作流。"),
  "Product": row("Produkt", "Producto", "Produit", "Prodotto", "Produto", "Product", "Produkt", "製品", "产品"),
  "Use Cases": row("Anwendungsfälle", "Casos de uso", "Cas d’usage", "Casi d’uso", "Casos de uso", "Toepassingen", "Användningsfall", "ユースケース", "使用场景"),
  "Pricing": row("Preise", "Precios", "Tarifs", "Prezzi", "Preços", "Prijzen", "Priser", "料金", "价格"),
  "Resources": row("Ressourcen", "Recursos", "Ressources", "Risorse", "Recursos", "Bronnen", "Resurser", "リソース", "资源"),
  "Company": row("Unternehmen", "Empresa", "Entreprise", "Azienda", "Empresa", "Bedrijf", "Företag", "会社", "公司"),
  "Log in": row("Anmelden", "Iniciar sesión", "Se connecter", "Accedi", "Entrar", "Inloggen", "Logga in", "ログイン", "登录"),
  "Sign in": row("Anmelden", "Iniciar sesión", "Se connecter", "Accedi", "Entrar", "Inloggen", "Logga in", "サインイン", "登录"),
  "Sign In": row("Anmelden", "Iniciar sesión", "Se connecter", "Accedi", "Entrar", "Inloggen", "Logga in", "サインイン", "登录"),
  "Sign Out": row("Abmelden", "Cerrar sesión", "Se déconnecter", "Esci", "Sair", "Uitloggen", "Logga ut", "ログアウト", "退出登录"),
  "Request a demo": row("Demo anfordern", "Solicitar una demo", "Demander une démo", "Richiedi una demo", "Solicitar demonstração", "Demo aanvragen", "Begär en demo", "デモを依頼", "申请演示"),
  "Talk to sales": row("Vertrieb kontaktieren", "Hablar con ventas", "Contacter le service commercial", "Parla con le vendite", "Falar com vendas", "Neem contact op met sales", "Prata med säljteamet", "営業に相談", "联系销售"),
  "See how it works": row("So funktioniert es", "Ver cómo funciona", "Voir comment cela fonctionne", "Scopri come funziona", "Veja como funciona", "Bekijk hoe het werkt", "Se hur det fungerar", "仕組みを見る", "查看工作原理"),
  "Compliance OS for iGaming marketing": row("Compliance-Betriebssystem für iGaming-Marketing", "Sistema operativo de cumplimiento para marketing de iGaming", "OS de conformité pour le marketing iGaming", "Sistema operativo di conformità per il marketing iGaming", "Sistema operacional de conformidade para marketing de iGaming", "Compliance-OS voor iGaming-marketing", "Compliance-OS för iGaming-marknadsföring", "iGamingマーケティング向けコンプライアンスOS", "iGaming营销合规操作系统"),
  "Dashboard": row("Dashboard", "Panel", "Tableau de bord", "Dashboard", "Painel", "Dashboard", "Instrumentpanel", "ダッシュボード", "仪表板"),
  "Overview": row("Übersicht", "Resumen", "Vue d’ensemble", "Panoramica", "Visão geral", "Overzicht", "Översikt", "概要", "概览"),
  "Review Queue": row("Prüfwarteschlange", "Cola de revisión", "File de révision", "Coda di revisione", "Fila de revisão", "Beoordelingswachtrij", "Granskningskö", "レビューキュー", "审核队列"),
  "Regulatory Dashboard": row("Regulatorisches Dashboard", "Panel regulatorio", "Tableau de bord réglementaire", "Dashboard normativo", "Painel regulatório", "Regelgevingsdashboard", "Regulatorisk instrumentpanel", "規制ダッシュボード", "监管仪表板"),
  "Audit Log": row("Prüfprotokoll", "Registro de auditoría", "Journal d’audit", "Registro di audit", "Log de auditoria", "Auditlogboek", "Granskningslogg", "監査ログ", "审计日志"),
  "Knowledge Base": row("Wissensdatenbank", "Base de conocimientos", "Base de connaissances", "Base di conoscenza", "Base de conhecimento", "Kennisbank", "Kunskapsbas", "ナレッジベース", "知识库"),
  "Brand Hub": row("Markenzentrale", "Centro de marca", "Centre de marque", "Hub del marchio", "Central da marca", "Merkhub", "Varumärkesnav", "ブランドハブ", "品牌中心"),
  "Team": row("Team", "Equipo", "Équipe", "Team", "Equipe", "Team", "Team", "チーム", "团队"),
  "Profile": row("Profil", "Perfil", "Profil", "Profilo", "Perfil", "Profiel", "Profil", "プロフィール", "个人资料"),
  "Settings": row("Einstellungen", "Configuración", "Paramètres", "Impostazioni", "Configurações", "Instellingen", "Inställningar", "設定", "设置"),
  "Billing": row("Abrechnung", "Facturación", "Facturation", "Fatturazione", "Faturamento", "Facturering", "Fakturering", "請求", "账单"),
  "Connections": row("Verbindungen", "Conexiones", "Connexions", "Connessioni", "Conexões", "Verbindingen", "Anslutningar", "接続", "连接"),
  "Admin Console": row("Admin-Konsole", "Consola de administración", "Console d’administration", "Console di amministrazione", "Console de administração", "Beheerconsole", "Administratörskonsol", "管理コンソール", "管理控制台"),
  "Contact": row("Kontakt", "Contacto", "Contact", "Contatti", "Contato", "Contact", "Kontakt", "お問い合わせ", "联系"),
  "Documentation": row("Dokumentation", "Documentación", "Documentation", "Documentazione", "Documentação", "Documentatie", "Dokumentation", "ドキュメント", "文档"),
  "Help Center": row("Hilfe-Center", "Centro de ayuda", "Centre d’aide", "Centro assistenza", "Central de ajuda", "Helpcentrum", "Hjälpcenter", "ヘルプセンター", "帮助中心"),
  "API Reference": row("API-Referenz", "Referencia de API", "Référence API", "Riferimento API", "Referência da API", "API-referentie", "API-referens", "APIリファレンス", "API参考"),
  "Community": row("Community", "Comunidad", "Communauté", "Comunità", "Comunidade", "Community", "Community", "コミュニティ", "社区"),
  "Privacy": row("Datenschutz", "Privacidad", "Confidentialité", "Privacy", "Privacidade", "Privacy", "Integritet", "プライバシー", "隐私"),
  "Terms": row("Bedingungen", "Términos", "Conditions", "Termini", "Termos", "Voorwaarden", "Villkor", "利用規約", "条款"),
  "Security": row("Sicherheit", "Seguridad", "Sécurité", "Sicurezza", "Segurança", "Beveiliging", "Säkerhet", "セキュリティ", "安全"),
  "Compliance": row("Compliance", "Cumplimiento", "Conformité", "Conformità", "Conformidade", "Compliance", "Efterlevnad", "コンプライアンス", "合规"),
  "Install": row("Installieren", "Instalar", "Installer", "Installa", "Instalar", "Installeren", "Installera", "インストール", "安装"),
  "Email": row("E-Mail", "Correo electrónico", "E-mail", "Email", "E-mail", "E-mail", "E-post", "メール", "电子邮件"),
  "Password": row("Passwort", "Contraseña", "Mot de passe", "Password", "Senha", "Wachtwoord", "Lösenord", "パスワード", "密码"),
  "New Password": row("Neues Passwort", "Nueva contraseña", "Nouveau mot de passe", "Nuova password", "Nova senha", "Nieuw wachtwoord", "Nytt lösenord", "新しいパスワード", "新密码"),
  "Confirm Password": row("Passwort bestätigen", "Confirmar contraseña", "Confirmer le mot de passe", "Conferma password", "Confirmar senha", "Wachtwoord bevestigen", "Bekräfta lösenord", "パスワードを確認", "确认密码"),
  "Forgot password?": row("Passwort vergessen?", "¿Olvidaste tu contraseña?", "Mot de passe oublié ?", "Password dimenticata?", "Esqueceu a senha?", "Wachtwoord vergeten?", "Glömt lösenordet?", "パスワードをお忘れですか？", "忘记密码？"),
  "Create account": row("Konto erstellen", "Crear cuenta", "Créer un compte", "Crea account", "Criar conta", "Account maken", "Skapa konto", "アカウントを作成", "创建账户"),
  "Save changes": row("Änderungen speichern", "Guardar cambios", "Enregistrer les modifications", "Salva modifiche", "Salvar alterações", "Wijzigingen opslaan", "Spara ändringar", "変更を保存", "保存更改"),
  "Save": row("Speichern", "Guardar", "Enregistrer", "Salva", "Salvar", "Opslaan", "Spara", "保存", "保存"),
  "Cancel": row("Abbrechen", "Cancelar", "Annuler", "Annulla", "Cancelar", "Annuleren", "Avbryt", "キャンセル", "取消"),
  "Delete": row("Löschen", "Eliminar", "Supprimer", "Elimina", "Excluir", "Verwijderen", "Ta bort", "削除", "删除"),
  "Edit": row("Bearbeiten", "Editar", "Modifier", "Modifica", "Editar", "Bewerken", "Redigera", "編集", "编辑"),
  "Add": row("Hinzufügen", "Añadir", "Ajouter", "Aggiungi", "Adicionar", "Toevoegen", "Lägg till", "追加", "添加"),
  "Submit": row("Absenden", "Enviar", "Soumettre", "Invia", "Enviar", "Indienen", "Skicka", "送信", "提交"),
  "Approve": row("Genehmigen", "Aprobar", "Approuver", "Approva", "Aprovar", "Goedkeuren", "Godkänn", "承認", "批准"),
  "Reject": row("Ablehnen", "Rechazar", "Rejeter", "Rifiuta", "Rejeitar", "Afwijzen", "Avvisa", "却下", "拒绝"),
  "Approved": row("Genehmigt", "Aprobado", "Approuvé", "Approvato", "Aprovado", "Goedgekeurd", "Godkänd", "承認済み", "已批准"),
  "Rejected": row("Abgelehnt", "Rechazado", "Rejeté", "Rifiutato", "Rejeitado", "Afgewezen", "Avvisad", "却下済み", "已拒绝"),
  "Pending": row("Ausstehend", "Pendiente", "En attente", "In attesa", "Pendente", "In behandeling", "Väntande", "保留中", "待处理"),
  "Under review": row("In Prüfung", "En revisión", "En cours de révision", "In revisione", "Em revisão", "In beoordeling", "Under granskning", "レビュー中", "审核中"),
  "Needs review": row("Prüfung erforderlich", "Requiere revisión", "Révision requise", "Richiede revisione", "Requer revisão", "Beoordeling nodig", "Kräver granskning", "要レビュー", "需要审核"),
  "In progress": row("In Bearbeitung", "En curso", "En cours", "In corso", "Em andamento", "Bezig", "Pågår", "進行中", "进行中"),
  "Loading…": row("Wird geladen…", "Cargando…", "Chargement…", "Caricamento…", "Carregando…", "Laden…", "Laddar…", "読み込み中…", "加载中…"),
  "No data available": row("Keine Daten verfügbar", "No hay datos disponibles", "Aucune donnée disponible", "Nessun dato disponibile", "Nenhum dado disponível", "Geen gegevens beschikbaar", "Inga data tillgängliga", "データがありません", "暂无数据"),
  "Try again": row("Erneut versuchen", "Intentar de nuevo", "Réessayer", "Riprova", "Tentar novamente", "Opnieuw proberen", "Försök igen", "もう一度試す", "重试"),
  "Back": row("Zurück", "Atrás", "Retour", "Indietro", "Voltar", "Terug", "Tillbaka", "戻る", "返回"),
  "Next": row("Weiter", "Siguiente", "Suivant", "Avanti", "Próximo", "Volgende", "Nästa", "次へ", "下一步"),
  "Search": row("Suchen", "Buscar", "Rechercher", "Cerca", "Pesquisar", "Zoeken", "Sök", "検索", "搜索"),
  "Notifications": row("Benachrichtigungen", "Notificaciones", "Notifications", "Notifiche", "Notificações", "Meldingen", "Aviseringar", "通知", "通知"),
  "No notifications yet": row("Noch keine Benachrichtigungen", "Aún no hay notificaciones", "Aucune notification pour le moment", "Ancora nessuna notifica", "Ainda não há notificações", "Nog geen meldingen", "Inga aviseringar ännu", "通知はまだありません", "暂无通知"),
  "Invite Team Member": row("Teammitglied einladen", "Invitar a un miembro del equipo", "Inviter un membre de l’équipe", "Invita membro del team", "Convidar membro da equipe", "Teamlid uitnodigen", "Bjud in teammedlem", "チームメンバーを招待", "邀请团队成员"),
  "Training Complete!": row("Training abgeschlossen!", "¡Formación completada!", "Formation terminée !", "Formazione completata!", "Treinamento concluído!", "Training voltooid!", "Utbildning klar!", "トレーニング完了！", "培训完成！"),
  "Verification Code": row("Bestätigungscode", "Código de verificación", "Code de vérification", "Codice di verifica", "Código de verificação", "Verificatiecode", "Verifieringskod", "認証コード", "验证码"),
  "Your activation journey": row("Ihr Aktivierungsprozess", "Tu proceso de activación", "Votre parcours d’activation", "Il tuo percorso di attivazione", "Sua jornada de ativação", "Uw activeringstraject", "Din aktiveringsresa", "アクティベーションの流れ", "您的激活流程"),
  "How QINIX works": row("So funktioniert QINIX", "Cómo funciona QINIX", "Comment fonctionne QINIX", "Come funziona QINIX", "Como o QINIX funciona", "Hoe QINIX werkt", "Så fungerar QINIX", "QINIXの仕組み", "QINIX的工作原理"),
  "Inside QINIX": row("In QINIX", "Dentro de QINIX", "Au cœur de QINIX", "Dentro QINIX", "Dentro do QINIX", "Binnen QINIX", "Inuti QINIX", "QINIXの内部", "QINIX内部"),
  "The problem": row("Das Problem", "El problema", "Le problème", "Il problema", "O problema", "Het probleem", "Problemet", "課題", "问题"),
  "What teams say": row("Was Teams sagen", "Lo que dicen los equipos", "Ce que disent les équipes", "Cosa dicono i team", "O que as equipes dizem", "Wat teams zeggen", "Vad team säger", "チームの声", "团队评价"),
  "Save time": row("Zeit sparen", "Ahorrar tiempo", "Gagner du temps", "Risparmia tempo", "Economize tempo", "Bespaar tijd", "Spara tid", "時間を節約", "节省时间"),
  "Reduce risk": row("Risiko reduzieren", "Reducir el riesgo", "Réduire les risques", "Riduci il rischio", "Reduza o risco", "Verminder risico", "Minska risk", "リスクを低減", "降低风险"),
  "Scale confidently": row("Sicher skalieren", "Escalar con confianza", "Évoluer en toute confiance", "Scala con fiducia", "Escale com confiança", "Schaal met vertrouwen", "Skala tryggt", "安心して拡大", "自信扩展"),
  "Audit-ready": row("Auditbereit", "Listo para auditoría", "Prêt pour l’audit", "Pronto per l’audit", "Pronto para auditoria", "Auditklaar", "Redo för revision", "監査対応", "审计就绪"),
  "Audit trail": row("Prüfpfad", "Rastro de auditoría", "Piste d’audit", "Traccia di audit", "Trilha de auditoria", "Audittrail", "Revisionsspår", "監査証跡", "审计跟踪"),
  "Regulatory citations": row("Regulatorische Quellenangaben", "Citas regulatorias", "Citations réglementaires", "Citazioni normative", "Citações regulatórias", "Regelgevingscitaten", "Regulatoriska hänvisningar", "規制引用", "监管引用"),
  "Territory knowledge": row("Gebietswissen", "Conocimiento territorial", "Connaissance territoriale", "Conoscenza territoriale", "Conhecimento territorial", "Gebiedskennis", "Territoriekunskap", "地域知識", "地区知识"),
  "Structured triage": row("Strukturierte Triage", "Triaje estructurado", "Triage structuré", "Triage strutturato", "Triagem estruturada", "Gestructureerde triage", "Strukturerad triage", "構造化トリアージ", "结构化分流"),
  "Grounded decision": row("Belegte Entscheidung", "Decisión fundamentada", "Décision étayée", "Decisione fondata", "Decisão fundamentada", "Onderbouwde beslissing", "Underbyggt beslut", "根拠に基づく判断", "有依据的决策"),
  "Searching knowledge base": row("Wissensdatenbank wird durchsucht", "Buscando en la base de conocimientos", "Recherche dans la base de connaissances", "Ricerca nella base di conoscenza", "Pesquisando na base de conhecimento", "Kennisbank doorzoeken", "Söker i kunskapsbasen", "ナレッジベースを検索中", "正在搜索知识库"),
  "Verifying sources": row("Quellen werden geprüft", "Verificando fuentes", "Vérification des sources", "Verifica delle fonti", "Verificando fontes", "Bronnen verifiëren", "Verifierar källor", "情報源を確認中", "正在验证来源"),
  "Building grounded decision": row("Belegte Entscheidung wird erstellt", "Creando una decisión fundamentada", "Construction d’une décision étayée", "Creazione di una decisione fondata", "Construindo uma decisão fundamentada", "Onderbouwde beslissing opbouwen", "Bygger underbyggt beslut", "根拠に基づく判断を作成中", "正在生成有依据的决策"),
};

/** Common-token fallback used for strings not yet represented as an exact phrase. */
const WORDS: Record<string, TranslationRow> = {
  "account": row("Konto", "cuenta", "compte", "account", "conta", "account", "konto", "アカウント", "账户"),
  "action": row("Aktion", "acción", "action", "azione", "ação", "actie", "åtgärd", "操作", "操作"),
  "active": row("aktiv", "activo", "actif", "attivo", "ativo", "actief", "aktiv", "有効", "活跃"),
  "ad": row("Anzeige", "anuncio", "publicité", "annuncio", "anúncio", "advertentie", "annons", "広告", "广告"),
  "ads": row("Anzeigen", "anuncios", "publicités", "annunci", "anúncios", "advertenties", "annonser", "広告", "广告"),
  "add": row("hinzufügen", "añadir", "ajouter", "aggiungi", "adicionar", "toevoegen", "lägg till", "追加", "添加"),
  "all": row("alle", "todos", "tous", "tutti", "todos", "alle", "alla", "すべて", "全部"),
  "analytics": row("Analysen", "analítica", "analytique", "analisi", "análises", "analyses", "analys", "分析", "分析"),
  "and": row("und", "y", "et", "e", "e", "en", "och", "と", "和"),
  "approve": row("genehmigen", "aprobar", "approuver", "approva", "aprovar", "goedkeuren", "godkänn", "承認", "批准"),
  "approved": row("genehmigt", "aprobado", "approuvé", "approvato", "aprovado", "goedgekeurd", "godkänd", "承認済み", "已批准"),
  "archive": row("archivieren", "archivar", "archiver", "archivia", "arquivar", "archiveren", "arkivera", "アーカイブ", "归档"),
  "audit": row("Audit", "auditoría", "audit", "audit", "auditoria", "audit", "revision", "監査", "审计"),
  "available": row("verfügbar", "disponible", "disponible", "disponibile", "disponível", "beschikbaar", "tillgänglig", "利用可能", "可用"),
  "back": row("zurück", "atrás", "retour", "indietro", "voltar", "terug", "tillbaka", "戻る", "返回"),
  "base": row("Basis", "base", "base", "base", "base", "basis", "bas", "ベース", "基础"),
  "billing": row("Abrechnung", "facturación", "facturation", "fatturazione", "faturamento", "facturering", "fakturering", "請求", "账单"),
  "brand": row("Marke", "marca", "marque", "marchio", "marca", "merk", "varumärke", "ブランド", "品牌"),
  "campaign": row("Kampagne", "campaña", "campagne", "campagna", "campanha", "campagne", "kampanj", "キャンペーン", "活动"),
  "cancel": row("abbrechen", "cancelar", "annuler", "annulla", "cancelar", "annuleren", "avbryt", "キャンセル", "取消"),
  "change": row("Änderung", "cambio", "modification", "modifica", "alteração", "wijziging", "ändring", "変更", "更改"),
  "changes": row("Änderungen", "cambios", "modifications", "modifiche", "alterações", "wijzigingen", "ändringar", "変更", "更改"),
  "click": row("klicken", "hacer clic", "cliquer", "fai clic", "clicar", "klikken", "klicka", "クリック", "点击"),
  "close": row("schließen", "cerrar", "fermer", "chiudi", "fechar", "sluiten", "stäng", "閉じる", "关闭"),
  "company": row("Unternehmen", "empresa", "entreprise", "azienda", "empresa", "bedrijf", "företag", "会社", "公司"),
  "complete": row("vollständig", "completo", "complet", "completo", "completo", "volledig", "komplett", "完了", "完整"),
  "compliance": row("Compliance", "cumplimiento", "conformité", "conformità", "conformidade", "compliance", "efterlevnad", "コンプライアンス", "合规"),
  "contact": row("Kontakt", "contacto", "contact", "contatto", "contato", "contact", "kontakt", "お問い合わせ", "联系"),
  "content": row("Inhalt", "contenido", "contenu", "contenuto", "conteúdo", "inhoud", "innehåll", "コンテンツ", "内容"),
  "copy": row("Text", "texto", "contenu", "testo", "texto", "tekst", "text", "コピー", "文案"),
  "create": row("erstellen", "crear", "créer", "crea", "criar", "maken", "skapa", "作成", "创建"),
  "data": row("Daten", "datos", "données", "dati", "dados", "gegevens", "data", "データ", "数据"),
  "date": row("Datum", "fecha", "date", "data", "data", "datum", "datum", "日付", "日期"),
  "delete": row("löschen", "eliminar", "supprimer", "elimina", "excluir", "verwijderen", "ta bort", "削除", "删除"),
  "description": row("Beschreibung", "descripción", "description", "descrizione", "descrição", "beschrijving", "beskrivning", "説明", "描述"),
  "details": row("Details", "detalles", "détails", "dettagli", "detalhes", "details", "detaljer", "詳細", "详情"),
  "document": row("Dokument", "documento", "document", "documento", "documento", "document", "dokument", "ドキュメント", "文档"),
  "documentation": row("Dokumentation", "documentación", "documentation", "documentazione", "documentação", "documentatie", "dokumentation", "ドキュメント", "文档"),
  "download": row("herunterladen", "descargar", "télécharger", "scarica", "baixar", "downloaden", "ladda ner", "ダウンロード", "下载"),
  "draft": row("Entwurf", "borrador", "brouillon", "bozza", "rascunho", "concept", "utkast", "下書き", "草稿"),
  "edit": row("bearbeiten", "editar", "modifier", "modifica", "editar", "bewerken", "redigera", "編集", "编辑"),
  "email": row("E-Mail", "correo", "e-mail", "email", "e-mail", "e-mail", "e-post", "メール", "电子邮件"),
  "error": row("Fehler", "error", "erreur", "errore", "erro", "fout", "fel", "エラー", "错误"),
  "export": row("exportieren", "exportar", "exporter", "esporta", "exportar", "exporteren", "exportera", "エクスポート", "导出"),
  "failed": row("fehlgeschlagen", "falló", "échoué", "non riuscito", "falhou", "mislukt", "misslyckades", "失敗", "失败"),
  "file": row("Datei", "archivo", "fichier", "file", "arquivo", "bestand", "fil", "ファイル", "文件"),
  "for": row("für", "para", "pour", "per", "para", "voor", "för", "のため", "用于"),
  "from": row("von", "de", "de", "da", "de", "van", "från", "から", "来自"),
  "generate": row("generieren", "generar", "générer", "genera", "gerar", "genereren", "generera", "生成", "生成"),
  "generated": row("generiert", "generado", "généré", "generato", "gerado", "gegenereerd", "genererad", "生成済み", "已生成"),
  "help": row("Hilfe", "ayuda", "aide", "aiuto", "ajuda", "hulp", "hjälp", "ヘルプ", "帮助"),
  "history": row("Verlauf", "historial", "historique", "cronologia", "histórico", "geschiedenis", "historik", "履歴", "历史"),
  "in": row("in", "en", "dans", "in", "em", "in", "i", "内", "在"),
  "invite": row("einladen", "invitar", "inviter", "invita", "convidar", "uitnodigen", "bjud in", "招待", "邀请"),
  "is": row("ist", "es", "est", "è", "é", "is", "är", "です", "是"),
  "knowledge": row("Wissen", "conocimiento", "connaissance", "conoscenza", "conhecimento", "kennis", "kunskap", "知識", "知识"),
  "language": row("Sprache", "idioma", "langue", "lingua", "idioma", "taal", "språk", "言語", "语言"),
  "legal": row("Recht", "legal", "juridique", "legale", "jurídico", "juridisch", "juridisk", "法務", "法律"),
  "live": row("live", "en vivo", "en direct", "in diretta", "ao vivo", "live", "live", "ライブ", "实时"),
  "loading": row("wird geladen", "cargando", "chargement", "caricamento", "carregando", "laden", "laddar", "読み込み中", "加载中"),
  "log": row("Protokoll", "registro", "journal", "registro", "log", "logboek", "logg", "ログ", "日志"),
  "manage": row("verwalten", "gestionar", "gérer", "gestisci", "gerenciar", "beheren", "hantera", "管理", "管理"),
  "marketing": row("Marketing", "marketing", "marketing", "marketing", "marketing", "marketing", "marknadsföring", "マーケティング", "营销"),
  "member": row("Mitglied", "miembro", "membre", "membro", "membro", "lid", "medlem", "メンバー", "成员"),
  "members": row("Mitglieder", "miembros", "membres", "membri", "membros", "leden", "medlemmar", "メンバー", "成员"),
  "message": row("Nachricht", "mensaje", "message", "messaggio", "mensagem", "bericht", "meddelande", "メッセージ", "消息"),
  "name": row("Name", "nombre", "nom", "nome", "nome", "naam", "namn", "名前", "名称"),
  "new": row("neu", "nuevo", "nouveau", "nuovo", "novo", "nieuw", "ny", "新規", "新建"),
  "next": row("weiter", "siguiente", "suivant", "avanti", "próximo", "volgende", "nästa", "次へ", "下一步"),
  "no": row("kein", "no", "aucun", "nessun", "não", "geen", "ingen", "いいえ", "无"),
  "notifications": row("Benachrichtigungen", "notificaciones", "notifications", "notifiche", "notificações", "meldingen", "aviseringar", "通知", "通知"),
  "of": row("von", "de", "de", "di", "de", "van", "av", "の", "的"),
  "on": row("auf", "en", "sur", "su", "em", "op", "på", "オン", "在"),
  "open": row("öffnen", "abrir", "ouvrir", "apri", "abrir", "openen", "öppna", "開く", "打开"),
  "organization": row("Organisation", "organización", "organisation", "organizzazione", "organização", "organisatie", "organisation", "組織", "组织"),
  "or": row("oder", "o", "ou", "o", "ou", "of", "eller", "または", "或"),
  "owner": row("Eigentümer", "propietario", "propriétaire", "proprietario", "proprietário", "eigenaar", "ägare", "所有者", "所有者"),
  "page": row("Seite", "página", "page", "pagina", "página", "pagina", "sida", "ページ", "页面"),
  "password": row("Passwort", "contraseña", "mot de passe", "password", "senha", "wachtwoord", "lösenord", "パスワード", "密码"),
  "pending": row("ausstehend", "pendiente", "en attente", "in attesa", "pendente", "in behandeling", "väntande", "保留中", "待处理"),
  "plan": row("Plan", "plan", "forfait", "piano", "plano", "abonnement", "plan", "プラン", "方案"),
  "please": row("bitte", "por favor", "veuillez", "per favore", "por favor", "alstublieft", "vänligen", "お願いします", "请"),
  "policy": row("Richtlinie", "política", "politique", "politica", "política", "beleid", "policy", "ポリシー", "政策"),
  "pricing": row("Preise", "precios", "tarifs", "prezzi", "preços", "prijzen", "priser", "料金", "价格"),
  "privacy": row("Datenschutz", "privacidad", "confidentialité", "privacy", "privacidade", "privacy", "integritet", "プライバシー", "隐私"),
  "product": row("Produkt", "producto", "produit", "prodotto", "produto", "product", "produkt", "製品", "产品"),
  "profile": row("Profil", "perfil", "profil", "profilo", "perfil", "profiel", "profil", "プロフィール", "个人资料"),
  "question": row("Frage", "pregunta", "question", "domanda", "pergunta", "vraag", "fråga", "質問", "问题"),
  "queue": row("Warteschlange", "cola", "file", "coda", "fila", "wachtrij", "kö", "キュー", "队列"),
  "record": row("Datensatz", "registro", "enregistrement", "record", "registro", "record", "post", "記録", "记录"),
  "regulatory": row("regulatorisch", "regulatorio", "réglementaire", "normativo", "regulatório", "regelgevend", "regulatorisk", "規制", "监管"),
  "reject": row("ablehnen", "rechazar", "rejeter", "rifiuta", "rejeitar", "afwijzen", "avvisa", "却下", "拒绝"),
  "rejected": row("abgelehnt", "rechazado", "rejeté", "rifiutato", "rejeitado", "afgewezen", "avvisad", "却下済み", "已拒绝"),
  "remove": row("entfernen", "eliminar", "retirer", "rimuovi", "remover", "verwijderen", "ta bort", "削除", "移除"),
  "report": row("Bericht", "informe", "rapport", "rapporto", "relatório", "rapport", "rapport", "レポート", "报告"),
  "request": row("Anfrage", "solicitud", "demande", "richiesta", "solicitação", "verzoek", "begäran", "リクエスト", "请求"),
  "required": row("erforderlich", "obligatorio", "requis", "obbligatorio", "obrigatório", "verplicht", "obligatorisk", "必須", "必填"),
  "resources": row("Ressourcen", "recursos", "ressources", "risorse", "recursos", "bronnen", "resurser", "リソース", "资源"),
  "review": row("Prüfung", "revisión", "révision", "revisione", "revisão", "beoordeling", "granskning", "レビュー", "审核"),
  "reviewer": row("Prüfer", "revisor", "réviseur", "revisore", "revisor", "beoordelaar", "granskare", "レビュアー", "审核员"),
  "risk": row("Risiko", "riesgo", "risque", "rischio", "risco", "risico", "risk", "リスク", "风险"),
  "role": row("Rolle", "rol", "rôle", "ruolo", "função", "rol", "roll", "役割", "角色"),
  "rules": row("Regeln", "reglas", "règles", "regole", "regras", "regels", "regler", "ルール", "规则"),
  "save": row("speichern", "guardar", "enregistrer", "salva", "salvar", "opslaan", "spara", "保存", "保存"),
  "search": row("suchen", "buscar", "rechercher", "cerca", "pesquisar", "zoeken", "sök", "検索", "搜索"),
  "security": row("Sicherheit", "seguridad", "sécurité", "sicurezza", "segurança", "beveiliging", "säkerhet", "セキュリティ", "安全"),
  "select": row("auswählen", "seleccionar", "sélectionner", "seleziona", "selecionar", "selecteren", "välj", "選択", "选择"),
  "send": row("senden", "enviar", "envoyer", "invia", "enviar", "verzenden", "skicka", "送信", "发送"),
  "settings": row("Einstellungen", "configuración", "paramètres", "impostazioni", "configurações", "instellingen", "inställningar", "設定", "设置"),
  "source": row("Quelle", "fuente", "source", "fonte", "fonte", "bron", "källa", "情報源", "来源"),
  "sources": row("Quellen", "fuentes", "sources", "fonti", "fontes", "bronnen", "källor", "情報源", "来源"),
  "status": row("Status", "estado", "statut", "stato", "status", "status", "status", "ステータス", "状态"),
  "submit": row("absenden", "enviar", "soumettre", "invia", "enviar", "indienen", "skicka", "送信", "提交"),
  "subscription": row("Abonnement", "suscripción", "abonnement", "abbonamento", "assinatura", "abonnement", "prenumeration", "サブスクリプション", "订阅"),
  "summary": row("Zusammenfassung", "resumen", "résumé", "riepilogo", "resumo", "samenvatting", "sammanfattning", "概要", "摘要"),
  "team": row("Team", "equipo", "équipe", "team", "equipe", "team", "team", "チーム", "团队"),
  "terms": row("Bedingungen", "términos", "conditions", "termini", "termos", "voorwaarden", "villkor", "利用規約", "条款"),
  "the": row("der", "el", "le", "il", "o", "de", "den", "その", "该"),
  "this": row("dies", "este", "ce", "questo", "este", "dit", "detta", "この", "此"),
  "time": row("Zeit", "tiempo", "temps", "tempo", "tempo", "tijd", "tid", "時間", "时间"),
  "title": row("Titel", "título", "titre", "titolo", "título", "titel", "titel", "タイトル", "标题"),
  "to": row("zu", "a", "à", "a", "para", "naar", "till", "へ", "到"),
  "training": row("Training", "formación", "formation", "formazione", "treinamento", "training", "utbildning", "トレーニング", "培训"),
  "update": row("aktualisieren", "actualizar", "mettre à jour", "aggiorna", "atualizar", "bijwerken", "uppdatera", "更新", "更新"),
  "updates": row("Aktualisierungen", "actualizaciones", "mises à jour", "aggiornamenti", "atualizações", "updates", "uppdateringar", "更新情報", "更新"),
  "usage": row("Nutzung", "uso", "utilisation", "utilizzo", "uso", "gebruik", "användning", "使用状況", "用量"),
  "user": row("Benutzer", "usuario", "utilisateur", "utente", "usuário", "gebruiker", "användare", "ユーザー", "用户"),
  "users": row("Benutzer", "usuarios", "utilisateurs", "utenti", "usuários", "gebruikers", "användare", "ユーザー", "用户"),
  "view": row("anzeigen", "ver", "voir", "visualizza", "ver", "bekijken", "visa", "表示", "查看"),
  "with": row("mit", "con", "avec", "con", "com", "met", "med", "と", "与"),
  "workflow": row("Arbeitsablauf", "flujo de trabajo", "flux de travail", "flusso di lavoro", "fluxo de trabalho", "workflow", "arbetsflöde", "ワークフロー", "工作流"),
  "you": row("Sie", "tú", "vous", "tu", "você", "u", "du", "あなた", "您"),
  "your": row("Ihr", "tu", "votre", "tuo", "seu", "uw", "din", "あなたの", "您的"),
  "about": row("über", "sobre", "à propos", "su", "sobre", "over", "om", "について", "关于"),
  "access": row("Zugriff", "acceso", "accès", "accesso", "acesso", "toegang", "åtkomst", "アクセス", "访问"),
  "after": row("nach", "después", "après", "dopo", "depois", "na", "efter", "後", "之后"),
  "again": row("erneut", "de nuevo", "à nouveau", "di nuovo", "novamente", "opnieuw", "igen", "再度", "再次"),
  "an": row("ein", "un", "un", "un", "um", "een", "en", "一つの", "一个"),
  "any": row("beliebig", "cualquier", "tout", "qualsiasi", "qualquer", "elk", "valfri", "任意の", "任何"),
  "are": row("sind", "son", "sont", "sono", "são", "zijn", "är", "です", "是"),
  "as": row("als", "como", "comme", "come", "como", "als", "som", "として", "作为"),
  "automatically": row("automatisch", "automáticamente", "automatiquement", "automaticamente", "automaticamente", "automatisch", "automatiskt", "自動的に", "自动"),
  "before": row("vor", "antes", "avant", "prima", "antes", "voor", "före", "前", "之前"),
  "been": row("gewesen", "sido", "été", "stato", "sido", "geweest", "varit", "されました", "已"),
  "can": row("kann", "puede", "peut", "può", "pode", "kan", "kan", "できます", "可以"),
  "could": row("könnte", "podría", "pourrait", "potrebbe", "poderia", "zou kunnen", "kunde", "可能です", "可能"),
  "day": row("Tag", "día", "jour", "giorno", "dia", "dag", "dag", "日", "天"),
  "days": row("Tage", "días", "jours", "giorni", "dias", "dagen", "dagar", "日", "天"),
  "decision": row("Entscheidung", "decisión", "décision", "decisione", "decisão", "beslissing", "beslut", "判断", "决策"),
  "does": row("tut", "hace", "fait", "fa", "faz", "doet", "gör", "します", "执行"),
  "every": row("jede", "cada", "chaque", "ogni", "cada", "elke", "varje", "すべての", "每个"),
  "full": row("vollständig", "completo", "complet", "completo", "completo", "volledig", "fullständig", "完全", "完整"),
  "get": row("erhalten", "obtener", "obtenir", "ottieni", "obter", "krijgen", "få", "取得", "获取"),
  "has": row("hat", "tiene", "a", "ha", "tem", "heeft", "har", "あります", "有"),
  "have": row("haben", "tener", "avoir", "avere", "ter", "hebben", "ha", "あります", "有"),
  "here": row("hier", "aquí", "ici", "qui", "aqui", "hier", "här", "ここ", "这里"),
  "how": row("wie", "cómo", "comment", "come", "como", "hoe", "hur", "方法", "如何"),
  "if": row("wenn", "si", "si", "se", "se", "als", "om", "もし", "如果"),
  "into": row("in", "en", "dans", "in", "em", "in", "in i", "へ", "进入"),
  "last": row("letzte", "último", "dernier", "ultimo", "último", "laatste", "senaste", "最後", "最近"),
  "less": row("weniger", "menos", "moins", "meno", "menos", "minder", "mindre", "より少ない", "更少"),
  "limit": row("Grenze", "límite", "limite", "limite", "limite", "limiet", "gräns", "上限", "限制"),
  "limits": row("Grenzen", "límites", "limites", "limiti", "limites", "limieten", "gränser", "上限", "限制"),
  "manual": row("manuell", "manual", "manuel", "manuale", "manual", "handmatig", "manuell", "手動", "手动"),
  "more": row("mehr", "más", "plus", "più", "mais", "meer", "mer", "さらに", "更多"),
  "month": row("Monat", "mes", "mois", "mese", "mês", "maand", "månad", "月", "月"),
  "monthly": row("monatlich", "mensual", "mensuel", "mensile", "mensal", "maandelijks", "månatligen", "毎月", "每月"),
  "not": row("nicht", "no", "ne pas", "non", "não", "niet", "inte", "ではない", "不"),
  "only": row("nur", "solo", "uniquement", "solo", "somente", "alleen", "endast", "のみ", "仅"),
  "optional": row("optional", "opcional", "facultatif", "opzionale", "opcional", "optioneel", "valfri", "任意", "可选"),
  "other": row("andere", "otro", "autre", "altro", "outro", "andere", "annan", "その他", "其他"),
  "our": row("unser", "nuestro", "notre", "nostro", "nosso", "ons", "vår", "私たちの", "我们的"),
  "per": row("pro", "por", "par", "per", "por", "per", "per", "あたり", "每"),
  "processing": row("Verarbeitung", "procesando", "traitement", "elaborazione", "processamento", "verwerking", "bearbetning", "処理中", "处理中"),
  "ready": row("bereit", "listo", "prêt", "pronto", "pronto", "klaar", "redo", "準備完了", "就绪"),
  "responsible": row("verantwortlich", "responsable", "responsable", "responsabile", "responsável", "verantwoordelijk", "ansvarig", "責任ある", "负责"),
  "right": row("richtig", "correcto", "correct", "corretto", "correto", "juist", "rätt", "正しい", "正确"),
  "successfully": row("erfolgreich", "correctamente", "avec succès", "con successo", "com sucesso", "succesvol", "framgångsrikt", "正常に", "成功"),
  "that": row("das", "que", "que", "che", "que", "dat", "att", "それ", "该"),
  "their": row("ihr", "su", "leur", "loro", "seu", "hun", "deras", "彼らの", "他们的"),
  "there": row("dort", "allí", "là", "lì", "lá", "daar", "där", "そこ", "那里"),
  "through": row("durch", "mediante", "via", "tramite", "através", "via", "genom", "を通じて", "通过"),
  "today": row("heute", "hoy", "aujourd’hui", "oggi", "hoje", "vandaag", "idag", "今日", "今天"),
  "track": row("verfolgen", "seguir", "suivre", "traccia", "acompanhar", "volgen", "spåra", "追跡", "跟踪"),
  "under": row("unter", "bajo", "sous", "sotto", "sob", "onder", "under", "下", "下"),
  "use": row("verwenden", "usar", "utiliser", "usa", "usar", "gebruiken", "använd", "使用", "使用"),
  "via": row("über", "mediante", "via", "tramite", "via", "via", "via", "経由", "通过"),
  "we": row("wir", "nosotros", "nous", "noi", "nós", "wij", "vi", "私たち", "我们"),
  "what": row("was", "qué", "quoi", "cosa", "o que", "wat", "vad", "何", "什么"),
  "when": row("wann", "cuándo", "quand", "quando", "quando", "wanneer", "när", "いつ", "何时"),
  "where": row("wo", "dónde", "où", "dove", "onde", "waar", "var", "どこ", "哪里"),
  "which": row("welche", "cuál", "quel", "quale", "qual", "welke", "vilken", "どの", "哪个"),
  "will": row("wird", "será", "sera", "sarà", "será", "zal", "kommer att", "します", "将"),
  "within": row("innerhalb", "dentro de", "dans", "entro", "dentro de", "binnen", "inom", "以内", "以内"),
  "without": row("ohne", "sin", "sans", "senza", "sem", "zonder", "utan", "なしで", "无需"),
  "week": row("Woche", "semana", "semaine", "settimana", "semana", "week", "vecka", "週", "周"),
  "weekly": row("wöchentlich", "semanal", "hebdomadaire", "settimanale", "semanal", "wekelijks", "veckovis", "毎週", "每周"),
  "a": row("ein", "un", "un", "un", "um", "een", "en", "一つの", "一个"),
  "ai": row("KI", "IA", "IA", "IA", "IA", "AI", "AI", "AI", "人工智能"),
  "territory": row("Gebiet", "territorio", "territoire", "territorio", "território", "gebied", "territorium", "地域", "地区"),
  "territories": row("Gebiete", "territorios", "territoires", "territori", "territórios", "gebieden", "territorier", "地域", "地区"),
  "platform": row("Plattform", "plataforma", "plateforme", "piattaforma", "plataforma", "platform", "plattform", "プラットフォーム", "平台"),
  "admin": row("Administrator", "administración", "administration", "amministrazione", "administração", "beheer", "administration", "管理", "管理"),
  "at": row("bei", "en", "à", "a", "em", "bij", "vid", "で", "在"),
  "be": row("sein", "ser", "être", "essere", "ser", "zijn", "vara", "である", "是"),
  "by": row("durch", "por", "par", "da", "por", "door", "av", "によって", "由"),
  "must": row("muss", "debe", "doit", "deve", "deve", "moet", "måste", "必須", "必须"),
  "updated": row("aktualisiert", "actualizado", "mis à jour", "aggiornato", "atualizado", "bijgewerkt", "uppdaterad", "更新済み", "已更新"),
  "found": row("gefunden", "encontrado", "trouvé", "trovato", "encontrado", "gevonden", "hittad", "検出", "已找到"),
  "quiz": row("Quiz", "cuestionario", "quiz", "quiz", "questionário", "quiz", "quiz", "クイズ", "测验"),
  "one": row("ein", "uno", "un", "uno", "um", "één", "en", "一つ", "一个"),
  "enter": row("eingeben", "introducir", "saisir", "inserisci", "inserir", "invoeren", "ange", "入力", "输入"),
  "case": row("Fall", "caso", "cas", "caso", "caso", "geval", "fall", "ケース", "案例"),
  "up": row("hoch", "arriba", "haut", "su", "acima", "omhoog", "upp", "上", "上"),
  "hours": row("Stunden", "horas", "heures", "ore", "horas", "uur", "timmar", "時間", "小时"),
  "ask": row("fragen", "preguntar", "demander", "chiedi", "perguntar", "vragen", "fråga", "質問", "提问"),
  "policies": row("Richtlinien", "políticas", "politiques", "politiche", "políticas", "beleid", "policyer", "ポリシー", "政策"),
  "gambling": row("Glücksspiel", "juego", "jeu d’argent", "gioco d’azzardo", "jogos de azar", "gokken", "spel", "ギャンブル", "博彩"),
  "characters": row("Zeichen", "caracteres", "caractères", "caratteri", "caracteres", "tekens", "tecken", "文字", "字符"),
  "used": row("verwendet", "utilizado", "utilisé", "utilizzato", "usado", "gebruikt", "använd", "使用済み", "已使用"),
  "teams": row("Teams", "equipos", "équipes", "team", "equipes", "teams", "team", "チーム", "团队"),
  "min": row("Min.", "mín.", "min", "min", "mín.", "min.", "min", "分", "分钟"),
  "generations": row("Generierungen", "generaciones", "générations", "generazioni", "gerações", "generaties", "genereringar", "生成回数", "生成次数"),
  "generation": row("Generierung", "generación", "génération", "generazione", "geração", "generatie", "generering", "生成", "生成"),
  "value": row("Wert", "valor", "valeur", "valore", "valor", "waarde", "värde", "値", "值"),
  "text": row("Text", "texto", "texte", "testo", "texto", "tekst", "text", "テキスト", "文本"),
  "target": row("Ziel", "objetivo", "cible", "obiettivo", "alvo", "doel", "mål", "対象", "目标"),
  "score": row("Bewertung", "puntuación", "score", "punteggio", "pontuação", "score", "poäng", "スコア", "评分"),
  "least": row("mindestens", "menos", "moins", "meno", "menos", "minst", "minst", "最低", "至少"),
  "demo": row("Demo", "demo", "démo", "demo", "demonstração", "demo", "demo", "デモ", "演示"),
  "code": row("Code", "código", "code", "codice", "código", "code", "kod", "コード", "代码"),
  "advertising": row("Werbung", "publicidad", "publicité", "pubblicità", "publicidade", "advertenties", "annonsering", "広告", "广告"),
  "scans": row("Scans", "análisis", "analyses", "scansioni", "verificações", "scans", "skanningar", "スキャン", "扫描"),
  "book": row("buchen", "reservar", "réserver", "prenota", "agendar", "boeken", "boka", "予約", "预约"),
  "api": row("API", "API", "API", "API", "API", "API", "API", "API", "API"),
  "monitoring": row("Überwachung", "supervisión", "surveillance", "monitoraggio", "monitoramento", "monitoring", "övervakning", "監視", "监控"),
  "check": row("prüfen", "comprobar", "vérifier", "verifica", "verificar", "controleren", "kontrollera", "確認", "检查"),
  "yet": row("noch", "aún", "encore", "ancora", "ainda", "nog", "än", "まだ", "尚未"),
  "version": row("Version", "versión", "version", "versione", "versão", "versie", "version", "バージョン", "版本"),
  "us": row("uns", "nos", "nous", "noi", "nós", "ons", "oss", "私たち", "我们"),
  "start": row("starten", "iniciar", "commencer", "inizia", "iniciar", "starten", "starta", "開始", "开始"),
  "regulator": row("Regulierungsbehörde", "regulador", "régulateur", "regolatore", "regulador", "toezichthouder", "tillsynsmyndighet", "規制当局", "监管机构"),
  "organizations": row("Organisationen", "organizaciones", "organisations", "organizzazioni", "organizações", "organisaties", "organisationer", "組織", "组织"),
  "across": row("über", "en", "dans", "in", "em", "over", "över", "全体で", "跨"),
  "variant": row("Variante", "variante", "variante", "variante", "variante", "variant", "variant", "バリエーション", "变体"),
  "tables": row("Tabellen", "tablas", "tableaux", "tabelle", "tabelas", "tabellen", "tabeller", "表", "表格"),
  "super": row("Super", "super", "super", "super", "super", "super", "super", "スーパー", "超级"),
  "deployment": row("Bereitstellung", "despliegue", "déploiement", "distribuzione", "implantação", "implementatie", "driftsättning", "デプロイ", "部署"),
  "deploy": row("bereitstellen", "desplegar", "déployer", "distribuisci", "implantar", "implementeren", "driftsätt", "デプロイ", "部署"),
  "authenticated": row("authentifiziert", "autenticado", "authentifié", "autenticato", "autenticado", "geverifieerd", "autentiserad", "認証済み", "已认证"),
  "assign": row("zuweisen", "asignar", "attribuer", "assegna", "atribuir", "toewijzen", "tilldela", "割り当て", "分配"),
  "approval": row("Freigabe", "aprobación", "approbation", "approvazione", "aprovação", "goedkeuring", "godkännande", "承認", "批准"),
  "submitted": row("eingereicht", "enviado", "soumis", "inviato", "enviado", "ingediend", "inskickad", "提出済み", "已提交"),
  "results": row("Ergebnisse", "resultados", "résultats", "risultati", "resultados", "resultaten", "resultat", "結果", "结果"),
  "personal": row("persönlich", "personal", "personnel", "personale", "pessoal", "persoonlijk", "personlig", "個人", "个人"),
  "display": row("Anzeige", "visualización", "affichage", "visualizzazione", "exibição", "weergave", "visning", "表示", "展示"),
  "tool": row("Werkzeug", "herramienta", "outil", "strumento", "ferramenta", "hulpmiddel", "verktyg", "ツール", "工具"),
  "invitation": row("Einladung", "invitación", "invitation", "invito", "convite", "uitnodiging", "inbjudan", "招待", "邀请"),
  "first": row("zuerst", "primero", "premier", "prima", "primeiro", "eerst", "först", "最初", "首先"),
  "disabled": row("deaktiviert", "deshabilitado", "désactivé", "disabilitato", "desativado", "uitgeschakeld", "inaktiverad", "無効", "已禁用"),
  "actions": row("Aktionen", "acciones", "actions", "azioni", "ações", "acties", "åtgärder", "操作", "操作"),
  "viewer": row("Betrachter", "visor", "lecteur", "visualizzatore", "visualizador", "viewer", "visare", "閲覧者", "查看者"),
  "session": row("Sitzung", "sesión", "session", "sessione", "sessão", "sessie", "session", "セッション", "会话"),
  "reset": row("zurücksetzen", "restablecer", "réinitialiser", "reimposta", "redefinir", "opnieuw instellen", "återställ", "リセット", "重置"),
  "period": row("Zeitraum", "período", "période", "periodo", "período", "periode", "period", "期間", "周期"),
  "max": row("max.", "máx.", "max.", "max", "máx.", "max.", "max", "最大", "最大"),
  "jurisdictions": row("Rechtsgebiete", "jurisdicciones", "juridictions", "giurisdizioni", "jurisdições", "rechtsgebieden", "jurisdiktioner", "管轄区域", "司法管辖区"),
  "home": row("Startseite", "inicio", "accueil", "home", "início", "home", "startsida", "ホーム", "首页"),
  "enterprise": row("Unternehmen", "empresa", "entreprise", "enterprise", "empresarial", "enterprise", "företag", "エンタープライズ", "企业"),
  "created": row("erstellt", "creado", "créé", "creato", "criado", "gemaakt", "skapad", "作成済み", "已创建"),
  "campaigns": row("Kampagnen", "campañas", "campagnes", "campagne", "campanhas", "campagnes", "kampanjer", "キャンペーン", "活动"),
  "ago": row("zuvor", "hace", "il y a", "fa", "atrás", "geleden", "sedan", "前", "前"),
  "added": row("hinzugefügt", "añadido", "ajouté", "aggiunto", "adicionado", "toegevoegd", "tillagd", "追加済み", "已添加"),
  "service": row("Dienst", "servicio", "service", "servizio", "serviço", "dienst", "tjänst", "サービス", "服务"),
  "reviews": row("Prüfungen", "revisiones", "révisions", "revisioni", "revisões", "beoordelingen", "granskningar", "レビュー", "审核"),
  "recent": row("aktuell", "reciente", "récent", "recente", "recente", "recent", "senaste", "最近", "最近"),
  "push": row("senden", "enviar", "envoyer", "invia", "enviar", "pushen", "skicka", "送信", "推送"),
  "minutes": row("Minuten", "minutos", "minutes", "minuti", "minutos", "minuten", "minuter", "分", "分钟"),
  "media": row("Medien", "medios", "médias", "media", "mídia", "media", "media", "メディア", "媒体"),
  "marketer": row("Marketingmitarbeiter", "profesional de marketing", "spécialiste marketing", "responsabile marketing", "profissional de marketing", "marketeer", "marknadsförare", "マーケター", "营销人员"),
  "detected": row("erkannt", "detectado", "détecté", "rilevato", "detectado", "gedetecteerd", "upptäckt", "検出済み", "已检测"),
  "conversational": row("dialogorientiert", "conversacional", "conversationnel", "conversazionale", "conversacional", "conversationeel", "konversationell", "対話型", "对话式"),
  "citations": row("Quellenangaben", "citas", "citations", "citazioni", "citações", "bronverwijzingen", "källhänvisningar", "引用", "引用依据"),
  "app": row("App", "aplicación", "application", "app", "aplicativo", "app", "app", "アプリ", "应用"),
};

const englishLabels: Record<string, string> = {
  "nav.product": "Product",
  "nav.useCases": "Use Cases",
  "nav.pricing": "Pricing",
  "nav.resources": "Resources",
  "nav.company": "Company",
  "nav.login": "Log in",
  "nav.demo": "Request a demo",
  "hero.badge": "Compliance OS for iGaming marketing",
  "hero.cta.primary": "Request a demo",
  "hero.cta.secondary": "See how it works",
};

const I18nContext = createContext<Ctx | null>(null);

type Ctx = {
  lang: LangCode;
  setLang: (language: LangCode) => void;
  t: (key: string) => string;
  translate: (text: string) => string;
};

function preserveCase(source: string, translated: string): string {
  if (source.toUpperCase() === source && /[A-Z]/.test(source)) return translated.toUpperCase();
  if (source[0] && source[0] === source[0].toUpperCase()) {
    return translated.charAt(0).toUpperCase() + translated.slice(1);
  }
  return translated;
}

function localTranslate(text: string, language: LangCode): string {
  if (language === "en" || !text.trim()) return text;

  const leading = text.match(/^\s*/)?.[0] ?? "";
  const trailing = text.match(/\s*$/)?.[0] ?? "";
  const value = text.trim();
  const exact = PHRASES[value]?.[language];
  if (exact) return `${leading}${exact}${trailing}`;

  const translated = value.replace(/[A-Za-z][A-Za-z’'\-]*/g, (token) => {
    const entry = WORDS[token.toLowerCase()]?.[language];
    return entry ? preserveCase(token, entry) : token;
  });

  const compact = language === "zh" || language === "ja"
    ? translated
        .replace(/\s+([，。！？：；、])/g, "$1")
        .replace(/([\u3040-\u30ff\u3400-\u9fff])\s+(?=[\u3040-\u30ff\u3400-\u9fff])/g, "$1")
    : translated;
  return `${leading}${compact}${trailing}`;
}

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "NOSCRIPT", "SVG", "PATH"]);
const TRANSLATABLE_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"] as const;

function LocalPageTranslator({ language }: { language: LangCode }) {
  const textOriginals = useRef(new WeakMap<Text, string>());
  const attributeOriginals = useRef(new WeakMap<Element, Map<string, string>>());
  const internalMutation = useRef(false);

  useLayoutEffect(() => {
    if (typeof document === "undefined") return;

    const shouldSkip = (node: Node): boolean => {
      const parent = node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement;
      if (!parent) return true;
      return SKIP_TAGS.has(parent.tagName) || Boolean(parent.closest("[data-no-translate], .notranslate"));
    };

    const applyText = (node: Text, refreshOriginal = false) => {
      if (shouldSkip(node)) return;
      const current = node.nodeValue ?? "";
      if (!current.trim()) return;
      if (refreshOriginal || !textOriginals.current.has(node)) textOriginals.current.set(node, current);
      const original = textOriginals.current.get(node) ?? current;
      const next = localTranslate(original, language);
      if (current !== next) node.nodeValue = next;
    };

    const applyAttributes = (element: Element, refreshOriginal = false) => {
      if (shouldSkip(element)) return;
      let originals = attributeOriginals.current.get(element);
      if (!originals) {
        originals = new Map<string, string>();
        attributeOriginals.current.set(element, originals);
      }
      for (const attribute of TRANSLATABLE_ATTRIBUTES) {
        const current = element.getAttribute(attribute);
        if (!current?.trim()) continue;
        if (refreshOriginal || !originals.has(attribute)) originals.set(attribute, current);
        const original = originals.get(attribute) ?? current;
        const next = localTranslate(original, language);
        if (current !== next) element.setAttribute(attribute, next);
      }
    };

    const processNode = (node: Node, refreshOriginal = false) => {
      internalMutation.current = true;
      try {
        if (node.nodeType === Node.TEXT_NODE) {
          applyText(node as Text, refreshOriginal);
          return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE || shouldSkip(node)) return;
        const element = node as Element;
        applyAttributes(element, refreshOriginal);
        const walker = document.createTreeWalker(
          element,
          NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
          {
            acceptNode(candidate) {
              return shouldSkip(candidate) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
            },
          },
        );
        let candidate: Node | null;
        while ((candidate = walker.nextNode())) {
          if (candidate.nodeType === Node.TEXT_NODE) applyText(candidate as Text, refreshOriginal);
          else applyAttributes(candidate as Element, refreshOriginal);
        }
      } finally {
        internalMutation.current = false;
      }
    };

    processNode(document.body);

    const observer = new MutationObserver((mutations) => {
      if (internalMutation.current) return;
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          const node = mutation.target as Text;
          const original = textOriginals.current.get(node);
          if (!original || node.nodeValue !== localTranslate(original, language)) {
            processNode(node, true);
          }
        }
        if (mutation.type === "attributes") {
          const element = mutation.target as Element;
          const attribute = mutation.attributeName;
          const original = attribute ? attributeOriginals.current.get(element)?.get(attribute) : undefined;
          const current = attribute ? element.getAttribute(attribute) : null;
          if (!original || current !== localTranslate(original, language)) {
            processNode(element, true);
          }
        }
        for (const node of mutation.addedNodes) processNode(node);
      }
    });

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRIBUTES],
    });

    return () => observer.disconnect();
  }, [language]);

  return null;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => {
    if (typeof window === "undefined") return "en";
    const saved = window.localStorage.getItem(STORAGE_KEY) as LangCode | null;
    return saved && LANGUAGES.some((item) => item.code === saved) ? saved : "en";
  });

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((language: LangCode) => {
    window.localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
    setLangState(language);
  }, []);

  const translate = useCallback((text: string) => localTranslate(text, lang), [lang]);
  const t = useCallback((key: string) => localTranslate(englishLabels[key] ?? key, lang), [lang]);
  const value = useMemo(() => ({ lang, setLang, t, translate }), [lang, setLang, t, translate]);

  return (
    <I18nContext.Provider value={value}>
      <LocalPageTranslator language={lang} />
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      lang: "en",
      setLang: () => undefined,
      t: (key) => englishLabels[key] ?? key,
      translate: (text) => text,
    };
  }
  return ctx;
}

export const SUPPORTED_LANGUAGE_CODES = NON_ENGLISH_LANGUAGES;
