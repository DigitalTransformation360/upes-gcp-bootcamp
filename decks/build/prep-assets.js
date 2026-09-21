// Converts the official Google Cloud product icons (SVG) to PNG and copies brand/tool logos
// into decks/assets so the deck builder only reads local, verified files.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const DL = process.env.ICON_DL || 'C:/Users/Kartik/AppData/Local/Temp/claude/c--Users-Kartik-OneDrive-Desktop-weather-demo/580bc2af-09bc-4de2-9a78-b044981628d7/scratchpad/dl/legacy';
const ASSETS = path.join(__dirname, '..', 'assets');
const DESKTOP = 'C:/Users/Kartik/OneDrive/Desktop/weather-demo';

// key -> legacy icon folder name (Google Cloud icon pack, cloud.google.com/icons)
const ICONS = {
  bigquery: 'bigquery',
  storage: 'cloud_storage',
  pubsub: 'pubsub',
  dataflow: 'dataflow',
  airflow: 'cloud_composer',          // Managed Service for Apache Airflow (formerly Cloud Composer)
  spark: 'dataproc',                  // Managed Service for Apache Spark (formerly Dataproc)
  cloudrun: 'cloud_run',
  functions: 'cloud_functions',       // Cloud Run functions
  cloudsql: 'cloud_sql',
  spanner: 'cloud_spanner',
  bigtable: 'bigtable',
  firestore: 'firestore',
  datastudio: 'data_studio',
  looker: 'looker',
  agentplatform: 'vertexai',          // Gemini Enterprise Agent Platform (formerly Vertex AI)
  catalog: 'dataplex',                // Knowledge Catalog (formerly Dataplex)
  sdp: 'data_loss_prevention_api',    // Sensitive Data Protection (formerly Cloud DLP)
  iam: 'identity_and_access_management',
  monitoring: 'cloud_monitoring',
  logging: 'cloud_logging',
  shell: 'cloud_shell',
  compute: 'compute_engine',
  workflows: 'workflows',
  scheduler: 'cloud_scheduler',
  eventarc: 'eventarc',
  datastream: 'datastream',
  datafusion: 'cloud_data_fusion',
  billing: 'billing',
  kms: 'key_management_service',
  sharing: 'analytics_hub',           // BigQuery sharing (formerly Analytics Hub)
  gke: 'google_kubernetes_engine',
  build: 'cloud_build',
  // ML track
  automl: 'automl',
  vision: 'cloud_vision_api',
  translate: 'cloud_translation_api',
  naturallanguage: 'cloud_natural_language_api',
  documentai: 'document_ai',
  gpu: 'cloud_gpu',
  tpu: 'cloud_tpu',
  artifacts: 'artifact_registry',
  recommendations: 'recommendations_ai',
  speech: 'speech-to-text',
};

fs.mkdirSync(path.join(ASSETS, 'icons'), { recursive: true });
fs.mkdirSync(path.join(ASSETS, 'logos'), { recursive: true });

for (const [key, folder] of Object.entries(ICONS)) {
  const svgPath = path.join(DL, folder, `${folder}.svg`);
  const svg = fs.readFileSync(svgPath);
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 384 }, background: 'rgba(0,0,0,0)' }).render().asPng();
  fs.writeFileSync(path.join(ASSETS, 'icons', `${key}.png`), png);
}
console.log(`icons: ${Object.keys(ICONS).length}`);

const LOGOS = {
  '360dt-logo.png': `${DESKTOP}/fde-reel-assets/logos/brand/360dt-logo.png`,
  '360dt-icon.png': `${DESKTOP}/fde-reel-assets/logos/brand/360dt-icon-512.png`,
  'python.png': `${DESKTOP}/fde-reel-assets/logos/tools/python.png`,
  'github.png': `${DESKTOP}/fde-reel-assets/logos/tools/github.png`,
  'docker.png': `${DESKTOP}/fde-reel-assets/logos/tools/docker.png`,
};
for (const [name, src] of Object.entries(LOGOS)) fs.copyFileSync(src, path.join(ASSETS, 'logos', name));
console.log(`logos: ${Object.keys(LOGOS).length}`);
