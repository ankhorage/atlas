# Changelog

## 0.24.224

### Patch Changes

- d71b064: Update @ankhorage dependencies to their latest compatible releases and synchronize Devtools 4.0.92 managed files.

## 0.24.223

### Patch Changes

- 392cd40: Show the analyzed workspace in the materialized Atlas application: direct repository URL and multi-source restoration, manifest breadcrumbs, a copy-repository-links header action, and the existing graph, tree, rules, audit export, filter and settings panels. Same-origin `GET /api/workspace/load` and `GET /api/audit` routes serve the workspace and its audit exports.

  Repository and workspace popovers open as bottom sheets on compact widths, the manifest header uses the inverted surface, and the header wraps within the 180px limit with 48px touch targets.

  On compact widths the source controls, copy-links and saved-workspace menu move behind one "Open repository source and workspace" button, using the ZORA inline Popover.

  The materialized application now bundles its application-owned modules in one build, so the panels and capabilities share one session per StateAdapter, and no longer runs the screen data loader that posted to the dependency-graph action without input.

  The materialized application now centers its loading indicator, applies the page stylesheet, pads the
  manifest header like the served header, and keeps the compact ZORA web TreeView with its node icons.

  The header groups its source controls and theme toggle like the served header, with the account menu
  inside the source controls behind a single icon trigger.

  The materialized application replaces the Next.js frontend. `bun run build` exports it for the web
  into `public/`, and Next.js now hosts only that export and the API routes, for the `atlas` viewer and
  the Docker image too. The `NEXT_PUBLIC_SETTINGS_*` viewer defaults are fixed at that export. The theme
  toggle is named "Use dark mode" / "Use light mode", in the offline report as well.

  The "Workspace" trigger is outlined again, Escape closes only the topmost overlay, and the saved
  workspace selector's accessible name includes its label (ZORA 36.24.0, Surface 17.6.0).

## 0.24.222

### Patch Changes

- e80fa72: Update dependencies: `@ankhorage/infra`.

## 0.24.221

### Patch Changes

- 5fc02c6: Update dependencies: `@ankhorage/zora`.

## 0.24.220

### Patch Changes

- 3ab836d: Update dependencies: `@ankhorage/zora`.

## 0.24.219

### Patch Changes

- 3ecd11e: Update dependencies: `@ankhorage/zora`.

## 0.24.218

### Patch Changes

- d11a8e0: Update dependencies: `@ankhorage/repository`.

## 0.24.217

### Patch Changes

- 1ab5ca0: Update dependencies: `@ankhorage/zora`.

## 0.24.216

### Patch Changes

- 67739b9: Update dependencies: `@ankhorage/zora`.

## 0.24.215

### Patch Changes

- 30698d0: Update dependencies: `@ankhorage/infra`.
- 7cee86d: Update dependencies: `@ankhorage/runtime`.

## 0.24.214

### Patch Changes

- 86ee82e: Update dependencies: `@ankhorage/runtime`.
- bfa1f38: Update dependencies: `@ankhorage/contracts`.

## 0.24.213

### Patch Changes

- 478677f: Update dependencies: `@ankhorage/zora`.
- 73f9415: Update dependencies: `@ankhorage/utility`.
- fb758ae: Update dependencies: `@ankhorage/zora`.

## 0.24.212

### Patch Changes

- f457340: Update dependencies: `@ankhorage/runtime`.

## 0.24.211

### Patch Changes

- 2f4a8e6: Update dependencies: `@ankhorage/zora`.

## 0.24.210

### Patch Changes

- 526a3c3: Update dependencies: `@ankhorage/zora`.

## 0.24.209

### Patch Changes

- 0f8a328: Update dependencies: `@ankhorage/repository`.

## 0.24.208

### Patch Changes

- 391837a: Update dependencies: `@ankhorage/contracts`.

## 0.24.207

### Patch Changes

- ee45afb: Declare the workspace shell of the Atlas application in its manifest: branding, saved-workspace management and account controls. The materialized application now restores saved workspaces, initializes repository default branches, publishes the selection and persists repository colors. A client-safe `GET /api/auth/github/session` route serves the account view.

## 0.24.206

### Patch Changes

- e5e008c: Update dependencies: `@ankhorage/utility`.

## 0.24.205

### Patch Changes

- 271eb92: Update dependencies: `@ankhorage/zora`.

## 0.24.204

### Patch Changes

- e2f2def: Update dependencies: `@ankhorage/runtime`.

## 0.24.203

### Patch Changes

- 92091dc: Update dependencies: `@ankhorage/zora`.

## 0.24.202

### Patch Changes

- 425dbef: Update dependencies: `@ankhorage/repository`.
- 6b1c731: Update dependencies: `@ankhorage/infra`.
- e1a1e74: Update dependencies: `@ankhorage/runtime`.

## 0.24.201

### Patch Changes

- fc0c87a: Update dependencies: `@ankhorage/contracts`.

## 0.24.200

### Patch Changes

- ddff9ba: Update dependencies: `@ankhorage/contracts`.

## 0.24.199

### Patch Changes

- 428e63a: Update dependencies: `@ankhorage/zora`.

## 0.24.198

### Patch Changes

- 5249c15: Update dependencies: `@ankhorage/runtime`.

## 0.24.197

### Patch Changes

- dbff716: Update dependencies: `@ankhorage/runtime`.

## 0.24.196

### Patch Changes

- 74f42fa: Update dependencies: `@ankhorage/runtime`.

## 0.24.195

### Patch Changes

- 31170eb: Update dependencies: `@ankhorage/zora`.
- a023e4f: Update dependencies: `@ankhorage/contracts`.

## 0.24.194

### Patch Changes

- a0d50a2: Declare the workspace header (brand, repository-source controls and theme mode toggle) in the root manifest, compose the repository-source binding context and application dependencies into the materialized application, seed its color picker state, and update Ankhorage packages.

## 0.24.193

### Patch Changes

- d653cef: Update dependencies: `@ankhorage/repository`.
- f399471: Update dependencies: `@ankhorage/runtime`.

## 0.24.192

### Patch Changes

- 228f8c4: Update dependencies: `@ankhorage/contracts`.

## 0.24.191

### Patch Changes

- dfd1fda: Register the existing repository color picker in the materialized application through Projects
  `componentRegistryEntries`, bound to the shared Runtime StateAdapter, and update Ankhorage
  dependencies, including ZORA 36.12.3.

## 0.24.190

### Patch Changes

- 1e745e5: Add `app:materialize`, which generates the Atlas application from the root manifest through the published Projects materializer. The served UI is unchanged.

## 0.24.189

### Patch Changes

- ad23e32: Update dependencies: `@ankhorage/runtime`.

## 0.24.188

### Patch Changes

- 340c4f9: Update dependencies: `@ankhorage/repository`.

## 0.24.187

### Patch Changes

- ed2c153: Update dependencies: `@ankhorage/infra`.

## 0.24.186

### Patch Changes

- f89c7a2: Update dependencies: `@ankhorage/infra`.
- d84c147: Update dependencies: `@ankhorage/utility`.

## 0.24.185

### Patch Changes

- cf3a694: Update dependencies: `@ankhorage/project-detector`.

## 0.24.184

### Patch Changes

- 0884b1f: Update dependencies: `@ankhorage/runtime`.

## 0.24.183

### Patch Changes

- f3c941e: Update dependencies: `@ankhorage/infra`.

## 0.24.182

### Patch Changes

- 3f0f74e: Update dependencies: `@ankhorage/runtime`.

## 0.24.181

### Patch Changes

- 25dc151: Update dependencies: `@ankhorage/repository`.

## 0.24.180

### Patch Changes

- 7d8817c: Update dependencies: `@ankhorage/runtime`.
- 9a3fe4b: Resolve optional Next.js App Router catch-all route endpoints through the published dependency graph projection.

## 0.24.179

### Patch Changes

- fc3103a: Update dependencies: `@ankhorage/repository`.

## 0.24.178

### Patch Changes

- 9823b96: Update dependencies: `@ankhorage/runtime`.

## 0.24.177

### Patch Changes

- 98b00ef: Update dependencies: `@ankhorage/runtime`.

## 0.24.176

### Patch Changes

- 8a48a39: Update dependencies: `@ankhorage/runtime`.

## 0.24.175

### Patch Changes

- b6ba6a9: Update dependencies: `@ankhorage/repository`.

## 0.24.174

### Patch Changes

- 9dcf734: Update dependencies: `@ankhorage/runtime`.

## 0.24.173

### Patch Changes

- afbaae5: Update dependencies: `@ankhorage/runtime`.

## 0.24.172

### Patch Changes

- e92f6f7: Update dependencies: `@ankhorage/runtime`.

## 0.24.171

### Patch Changes

- f3156fc: Update dependencies: `@ankhorage/repository`.

## 0.24.170

### Patch Changes

- 6a2ad65: Update dependencies: `@ankhorage/runtime`.

## 0.24.169

### Patch Changes

- 163b36a: Update dependencies: `@ankhorage/contracts`.
- f4de574: Update dependencies: `@ankhorage/runtime`.

## 0.24.168

### Patch Changes

- ec795d1: Update dependencies: `@ankhorage/runtime`.

## 0.24.167

### Patch Changes

- 183bddb: Update dependencies: `@ankhorage/runtime`.
- c9e0a28: Update dependencies: `@ankhorage/contracts`.

## 0.24.166

### Patch Changes

- 296bed6: Update dependencies: `@ankhorage/runtime`.

## 0.24.165

### Patch Changes

- 37db438: Update dependencies: `@ankhorage/contracts`.

## 0.24.164

### Patch Changes

- be7de75: Update dependencies: `@ankhorage/runtime`.

## 0.24.163

### Patch Changes

- 657eb16: Update dependencies: `@ankhorage/utility`.

## 0.24.162

### Patch Changes

- d6b97d9: Update dependencies: `@ankhorage/runtime`.

## 0.24.161

### Patch Changes

- 4adc884: Update dependencies: `@ankhorage/runtime`.

## 0.24.160

### Patch Changes

- c4bd830: Update dependencies: `@ankhorage/runtime`.
- 2599e6c: Update dependencies: `@ankhorage/contracts`.

## 0.24.159

### Patch Changes

- 7ba9662: Update dependencies: `@ankhorage/runtime`.

## 0.24.158

### Patch Changes

- 4fbd85a: Update dependencies: `@ankhorage/runtime`.

## 0.24.157

### Patch Changes

- bec2389: Disable the graph zoom slider until the graph controller is ready, so early keyboard or pointer input is no longer silently discarded.

## 0.24.156

### Patch Changes

- 432dada: Update dependencies: `@ankhorage/runtime`.

## 0.24.155

### Patch Changes

- 58199d1: Update dependencies: `@ankhorage/contracts`.

## 0.24.154

### Patch Changes

- d59ed67: Update dependencies: `@ankhorage/runtime`.

## 0.24.153

### Patch Changes

- a10f458: Update dependencies: `@ankhorage/contracts`.

## 0.24.152

### Patch Changes

- 0c5930f: Update dependencies: `@ankhorage/runtime`.

## 0.24.151

### Patch Changes

- 2c77bc2: Update dependencies: `@ankhorage/runtime`.

## 0.24.150

### Patch Changes

- 1093886: Update dependencies: `@ankhorage/runtime`.

## 0.24.149

### Patch Changes

- 4a149f0: Update dependencies: `@ankhorage/contracts`.

## 0.24.148

### Patch Changes

- f8b5e6a: Update dependencies: `@ankhorage/repository`.

## 0.24.147

### Patch Changes

- 08f247f: Update dependencies: `@ankhorage/contracts`.

## 0.24.146

### Patch Changes

- 46ace68: Update dependencies: `@ankhorage/runtime`.

## 0.24.145

### Patch Changes

- 94a9ad0: Update dependencies: `@ankhorage/runtime`.

## 0.24.144

### Patch Changes

- 0f96b8f: Update dependencies: `@ankhorage/contracts`.

## 0.24.143

### Patch Changes

- b408983: Update dependencies: `@ankhorage/repository`.

## 0.24.142

### Patch Changes

- d73ba3a: Update dependencies: `@ankhorage/runtime`.

## 0.24.141

### Patch Changes

- 46bb7a2: Update dependencies: `@ankhorage/runtime`.
- 47860f3: Update dependencies: `@ankhorage/contracts`.
- 3c442d4: Update dependencies: `@ankhorage/repository`.

## 0.24.140

### Patch Changes

- 5ee780a: Update dependencies: `@ankhorage/repository`.

## 0.24.139

### Patch Changes

- a8f7052: Update dependencies: `@ankhorage/contracts`.

## 0.24.138

### Patch Changes

- 96d3056: Update dependencies: `@ankhorage/contracts`.

## 0.24.137

### Patch Changes

- c576b6c: Update dependencies: `@ankhorage/runtime`.

## 0.24.136

### Patch Changes

- 5a09e77: Update dependencies: `@ankhorage/runtime`.

## 0.24.135

### Patch Changes

- adeb356: Update dependencies: `@ankhorage/zora`.

## 0.24.134

### Patch Changes

- 0918ee3: Update dependencies: `@ankhorage/runtime`.

## 0.24.133

### Patch Changes

- e4ac603: Update dependencies: `@ankhorage/zora`.

## 0.24.132

### Patch Changes

- db8d1c2: Update dependencies: `@ankhorage/repository`.

## 0.24.131

### Patch Changes

- f891b91: Update dependencies: `@ankhorage/contracts`.

## 0.24.130

### Patch Changes

- f4c87b0: Update dependencies: `@ankhorage/repository`.

## 0.24.129

### Patch Changes

- 98e8e92: Update dependencies: `@ankhorage/contracts`.

## 0.24.128

### Patch Changes

- ca3622c: Update dependencies: `@ankhorage/runtime`.

## 0.24.127

### Patch Changes

- 7a3d14b: Update dependencies: `@ankhorage/contracts`.

## 0.24.126

### Patch Changes

- 06e4194: Update dependencies: `@ankhorage/zora`.

## 0.24.125

### Patch Changes

- a265b03: Update dependencies: `@ankhorage/runtime`.

## 0.24.124

### Patch Changes

- e5d406e: Update dependencies: `@ankhorage/zora`.

## 0.24.123

### Patch Changes

- 85e0835: Update dependencies: `@ankhorage/zora`.

## 0.24.122

### Patch Changes

- a9fb85c: Update dependencies: `@ankhorage/zora`.

## 0.24.121

### Patch Changes

- e32b2b0: Update dependencies: `@ankhorage/runtime`.

## 0.24.120

### Patch Changes

- dce3d01: Update dependencies: `@ankhorage/runtime`.

## 0.24.119

### Patch Changes

- f7572de: Update dependencies: `@ankhorage/contracts`.

## 0.24.118

### Patch Changes

- 1fb3153: Update dependencies: `@ankhorage/runtime`.

## 0.24.117

### Patch Changes

- d31561e: Update dependencies: `@ankhorage/contracts`.

## 0.24.116

### Patch Changes

- b5c3af0: Update dependencies: `@ankhorage/zora`.

## 0.24.115

### Patch Changes

- 73d3cd2: Update dependencies: `@ankhorage/zora`.

## 0.24.114

### Patch Changes

- c593515: Update dependencies: `@ankhorage/runtime`.

## 0.24.113

### Patch Changes

- 99de60c: Update dependencies: `@ankhorage/runtime`.

## 0.24.112

### Patch Changes

- f7fcd80: Update dependencies: `@ankhorage/contracts`.

## 0.24.111

### Patch Changes

- 90d6f73: Update dependencies: `@ankhorage/zora`.

## 0.24.110

### Patch Changes

- 5f2f233: Update dependencies: `@ankhorage/runtime`.

## 0.24.109

### Patch Changes

- 403630b: Update dependencies: `@ankhorage/runtime`.

## 0.24.108

### Patch Changes

- 097e077: Update dependencies: `@ankhorage/repository`.

## 0.24.107

### Patch Changes

- 3994667: Update dependencies: `@ankhorage/contracts`.

## 0.24.106

### Patch Changes

- 238de45: Update dependencies: `@ankhorage/runtime`.

## 0.24.105

### Patch Changes

- 779f775: Update dependencies: `@ankhorage/contracts`.

## 0.24.104

### Patch Changes

- fb6b22e: Update dependencies: `@ankhorage/repository`.

## 0.24.103

### Patch Changes

- 84ce14b: Update dependencies: `@ankhorage/contracts`.

## 0.24.102

### Patch Changes

- c548237: Update dependencies: `@ankhorage/zora`.

## 0.24.101

### Patch Changes

- 2ab2ebf: Update dependencies: `@ankhorage/runtime`.

## 0.24.100

### Patch Changes

- e63a94a: Update dependencies: `@ankhorage/runtime`.

## 0.24.99

### Patch Changes

- 9b361b2: Update dependencies: `@ankhorage/contracts`.

## 0.24.98

### Patch Changes

- 5e61e5a: Update dependencies: `@ankhorage/runtime`.

## 0.24.97

### Patch Changes

- 2609ba1: Update dependencies: `@ankhorage/repository`.

## 0.24.96

### Patch Changes

- 4acddbd: Update dependencies: `@ankhorage/contracts`.

## 0.24.95

### Patch Changes

- fdcac56: Update dependencies: `@ankhorage/zora`.

## 0.24.94

### Patch Changes

- 57c7fab: Update dependencies: `@ankhorage/zora`.

## 0.24.93

### Patch Changes

- cf45b86: Update dependencies: `@ankhorage/contracts`.

## 0.24.92

### Patch Changes

- cc312d6: Update dependencies: `@ankhorage/runtime`.

## 0.24.91

### Patch Changes

- 7f4bdc5: Update dependencies: `@ankhorage/zora`.

## 0.24.90

### Patch Changes

- 0fc7596: Update dependencies: `@ankhorage/zora`.

## 0.24.89

### Patch Changes

- 6f3e259: Update dependencies: `@ankhorage/contracts`.

## 0.24.88

### Patch Changes

- 590b73b: Update dependencies: `@ankhorage/zora`.

## 0.24.87

### Patch Changes

- 8ad29da: Update dependencies: `@ankhorage/zora`.

## 0.24.86

### Patch Changes

- 37c9e16: Update dependencies: `@ankhorage/contracts`.

## 0.24.85

### Patch Changes

- fbaf065: Update dependencies: `@ankhorage/runtime`.

## 0.24.84

### Patch Changes

- 91b614d: Update dependencies: `@ankhorage/zora`.

## 0.24.83

### Patch Changes

- 2a767d3: Update dependencies: `@ankhorage/repository`.

## 0.24.82

### Patch Changes

- 79096c9: Update dependencies: `@ankhorage/zora`.

## 0.24.81

### Patch Changes

- 1bc325b: Update dependencies: `@ankhorage/zora`.

## 0.24.80

### Patch Changes

- ab6d733: Update dependencies: `@ankhorage/runtime`.

## 0.24.79

### Patch Changes

- e058b06: Update dependencies: `@ankhorage/zora`.

## 0.24.78

### Patch Changes

- f40878c: Update dependencies: `@ankhorage/runtime`.

## 0.24.77

### Patch Changes

- 239fca1: Update dependencies: `@ankhorage/contracts`.

## 0.24.76

### Patch Changes

- 9f50690: Update dependencies: `@ankhorage/runtime`.

## 0.24.75

### Patch Changes

- d05427e: Update dependencies: `@ankhorage/runtime`.

## 0.24.74

### Patch Changes

- e68d5e9: Update dependencies: `@ankhorage/contracts`.

## 0.24.73

### Patch Changes

- bdbdbd1: Update dependencies: `@ankhorage/zora`.

## 0.24.72

### Patch Changes

- 449dd53: Update dependencies: `@ankhorage/runtime`.

## 0.24.71

### Patch Changes

- 4e547d8: Update dependencies: `@ankhorage/runtime`.

## 0.24.70

### Patch Changes

- db621ed: Update dependencies: `@ankhorage/contracts`.

## 0.24.69

### Patch Changes

- ef81af0: Update dependencies: `@ankhorage/infra`.

## 0.24.68

### Patch Changes

- eefdc0b: Update dependencies: `@ankhorage/zora`.

## 0.24.67

### Patch Changes

- 979241f: Update dependencies: `@ankhorage/zora`.

## 0.24.66

### Patch Changes

- 40ecf85: Update dependencies: `@ankhorage/runtime`.

## 0.24.65

### Patch Changes

- 8651b46: Update dependencies: `@ankhorage/runtime`.

## 0.24.64

### Patch Changes

- 987ed75: Update dependencies: `@ankhorage/runtime`.
- 38d6221: Update dependencies: `@ankhorage/contracts`.

## 0.24.63

### Patch Changes

- e0e477b: Update dependencies: `@ankhorage/zora`.

## 0.24.62

### Patch Changes

- d50fdba: Update dependencies: `@ankhorage/contracts`.

## 0.24.61

### Patch Changes

- bfba6b6: Update dependencies: `@ankhorage/contracts`.

## 0.24.60

### Patch Changes

- f2ca43c: Update dependencies: `@ankhorage/zora`.

## 0.24.59

### Patch Changes

- fd77807: Update dependencies: `@ankhorage/contracts`.

## 0.24.58

### Patch Changes

- a3c8d00: Update dependencies: `@ankhorage/runtime`.

## 0.24.57

### Patch Changes

- 5d84e7f: Update dependencies: `@ankhorage/zora`.

## 0.24.56

### Patch Changes

- 4999c99: Update dependencies: `@ankhorage/zora`.

## 0.24.55

### Patch Changes

- 273c646: Update dependencies: `@ankhorage/zora`.

## 0.24.54

### Patch Changes

- 211b2c0: Update dependencies: `@ankhorage/runtime`.

## 0.24.53

### Patch Changes

- 5ad396f: Update dependencies: `@ankhorage/runtime`.

## 0.24.52

### Patch Changes

- b922fab: Update dependencies: `@ankhorage/contracts`.

## 0.24.51

### Patch Changes

- f931ae1: Update dependencies: `@ankhorage/contracts`.

## 0.24.50

### Patch Changes

- 7a8266f: Update dependencies: `@ankhorage/contracts`.

## 0.24.49

### Patch Changes

- f42becb: Update dependencies: `@ankhorage/zora`.

## 0.24.48

### Patch Changes

- b3f8060: Update dependencies: `@ankhorage/zora`.

## 0.24.47

### Patch Changes

- dc8d6b4: Update dependencies: `@ankhorage/runtime`.

## 0.24.46

### Patch Changes

- e2303d3: Update dependencies: `@ankhorage/runtime`.

## 0.24.45

### Patch Changes

- e6fec71: Update dependencies: `@ankhorage/runtime`.

## 0.24.44

### Patch Changes

- 657e25f: Update dependencies: `@ankhorage/contracts`.

## 0.24.43

### Patch Changes

- 4702174: Update dependencies: `@ankhorage/runtime`.

## 0.24.42

### Patch Changes

- f4859ca: Update dependencies: `@ankhorage/repository`.

## 0.24.41

### Patch Changes

- 126e708: Update dependencies: `@ankhorage/infra`.

## 0.24.40

### Patch Changes

- a1b7158: Update dependencies: `@ankhorage/contracts`.

## 0.24.39

### Patch Changes

- 550a180: Update dependencies: `@ankhorage/zora`.

## 0.24.38

### Patch Changes

- f7463c4: Update dependencies: `@ankhorage/utility`.

## 0.24.37

### Patch Changes

- a89ee14: Update dependencies: `@ankhorage/utility`.

## 0.24.36

### Patch Changes

- 4344dc5: Update dependencies: `@ankhorage/zora`.

## 0.24.35

### Patch Changes

- 0189f79: Update dependencies: `@ankhorage/zora`.

## 0.24.34

### Patch Changes

- 8a008b6: Update dependencies: `@ankhorage/repository`.
- ae229a0: Update dependencies: `@ankhorage/runtime`.
- 56f95cf: Update dependencies: `@ankhorage/contracts`.

## 0.24.33

### Patch Changes

- 0e9ebfe: Update dependencies: `@ankhorage/zora`.

## 0.24.32

### Patch Changes

- 42f3b78: Update dependencies: `@ankhorage/zora`.

## 0.24.31

### Patch Changes

- 0ce9363: Update dependencies: `@ankhorage/zora`.

## 0.24.30

### Patch Changes

- 2c134ff: Update dependencies: `@ankhorage/zora`.

## 0.24.29

### Patch Changes

- 2ab8393: Update dependencies: `@ankhorage/zora`.

## 0.24.28

### Patch Changes

- c6dd3c2: Update dependencies: `@ankhorage/zora`.

## 0.24.27

### Patch Changes

- f4d5809: Update dependencies: `@ankhorage/zora`.

## 0.24.26

### Patch Changes

- 581ff02: Update dependencies: `@ankhorage/runtime`.

## 0.24.25

### Patch Changes

- 15b11d8: Update dependencies: `@ankhorage/zora`.

## 0.24.24

### Patch Changes

- 6d46a86: Update dependencies: `@ankhorage/contracts`.

## 0.24.23

### Patch Changes

- 7056b5d: Update dependencies: `@ankhorage/zora`.

## 0.24.22

### Patch Changes

- 488acac: Update dependencies: `@ankhorage/repository`.
- bdc50ad: Update dependencies: `@ankhorage/infra`.
- 41e4c0f: Update dependencies: `@ankhorage/zora`.

## 0.24.21

### Patch Changes

- 33b9da4: Update dependencies: `@ankhorage/runtime`.

## 0.24.20

### Patch Changes

- 5b3267d: Update dependencies: `@ankhorage/contracts`.

## 0.24.19

### Patch Changes

- 7ed0e29: Update dependencies: `@ankhorage/zora`.

## 0.24.18

### Patch Changes

- bddef2b: Update dependencies: `@ankhorage/zora`.

## 0.24.17

### Patch Changes

- 3a77ce6: Update dependencies: `@ankhorage/zora`.

## 0.24.16

### Patch Changes

- c9632c8: Update dependencies: `@ankhorage/zora`.

## 0.24.15

### Patch Changes

- 41f8444: Update dependencies: `@ankhorage/zora`.

## 0.24.14

### Patch Changes

- c65532b: Update dependencies: `@ankhorage/zora`.

## 0.24.13

### Patch Changes

- b4152e2: Update dependencies: `cytoscape`.

## 0.24.12

### Patch Changes

- 7984f13: Update dependencies: `@ankhorage/runtime`.

## 0.24.11

### Patch Changes

- 2767915: Update dependencies: `@ankhorage/infra`.

## 0.24.10

### Patch Changes

- e78d09b: Update dependencies: `@ankhorage/repository`.

## 0.24.9

### Patch Changes

- 55c40a5: Update dependencies: `@ankhorage/zora`.

## 0.24.8

### Patch Changes

- 2ee4c69: Update dependencies: `@ankhorage/infra-minikube`.

## 0.24.7

### Patch Changes

- 30421fe: Update dependencies: `@types/node`, `@types/react`, `cytoscape`, `playwright-core`, `react-dom`, `react`.

## 0.24.6

### Patch Changes

- d0aa267: Update dependencies: `@ankhorage/infra-local`.

## 0.24.5

### Patch Changes

- 844a970: Preserve intermediate repository owner input while preventing invalid values from reaching discovery transport.
- 0a42fc2: Activate saved workspaces reactively by restoring their source, repository selection, branches, and presentation into the shared Runtime state and analysis without a page reload.
- 65dfe60: Initialize each selected repository's actual default branch automatically for individual selection, Select all, and saved workspace activation, sharing one branch discovery per repository and avoiding duplicate analysis.
- 23d23a6: Fix workspace branch selection, restore repeated repository-picker control labels and empty-state feedback, preserve GitHub rate-limit responses, and consume the released Runtime scheduling and Repository organization-pagination support.
- 1822167: Fix the repository color picker, restore the owner and exclusions after a GitHub sign-in or sign-out redirect, and render a single responsive source control layout.

## 0.24.4

### Patch Changes

- d594546: Consume the canonical Color Theory tone-pair catalogue instead of the retired Templates export.

## 0.24.3

### Patch Changes

- 21af14e: Update the Infra dependency to the release that uses canonical provider identities and migrate the
  workspace dependency-graph loader to the canonical Runtime capability invocation.

## 0.24.2

### Patch Changes

- b95e7d1: Consume the separated HydraDB graph persistence adapter release.

## 0.24.1

### Patch Changes

- a88696e: Integrate the released wheel-only ZORA ColorPicker for repository graph colors.

## 0.24.0

### Minor Changes

- 8893847: Add lazy per-repository GitHub branch selection for workspaces.
- 08120cc: Persist immutable authorized GitHub repository analysis snapshots through HydraDB.

## 0.23.1

### Patch Changes

- 550bc84: Restore the repository vendor and compound-node projection switches while retaining the deferred package-prefix filter.

## 0.23.0

### Minor Changes

- a46c296: Adopt the ZORA 28 Grid/Wheel ColorPicker for repository graph colors.

## 0.22.5

### Patch Changes

- d644d00: Refit the graph after repository, filter, vendor, package-depth, and layout changes move nodes beyond the visible canvas.

## 0.22.4

### Patch Changes

- 7d07fd2: Refine workspace graph controls, tree navigation, and dependency graph colors.

## 0.22.3

### Patch Changes

- ac873a0: Start without a preselected example workspace when no source is configured.
- 40938f2: Render the workspace edge-to-edge without an outer inset, border, rounding, or shadow.

## 0.22.2

### Patch Changes

- 31eccef: Start Atlas with an included architecture showcase and add Java and TypeScript reference applications.

## 0.22.1

### Patch Changes

- f14f187: Preserve the settled graph viewport and retained node positions when repository selection changes.

## 0.22.0

### Minor Changes

- 4d0a428: Add evidence-backed feature and component navigation to the Atlas workspace tree.

## 0.21.7

### Patch Changes

- c70b75b: Publish Node-compatible JavaScript and TypeScript declarations for Atlas capabilities, CLI provider, and binary entrypoints.

## 0.21.6

### Patch Changes

- 044162f: Render the workspace graph loading indicator centered from the server-rendered first frame.

## 0.21.5

### Patch Changes

- 46e09a6: Let repository colors be selected from the published ZORA picker while validating their persisted overrides.

## 0.21.4

### Patch Changes

- 6663c6e: Fix multi-repository graph and tree identities so source modules follow real filesystem compounds.

## 0.21.3

### Patch Changes

- c0c4cb2: Refine the mobile graph workspace, compact header actions, and dialog close controls.

## 0.21.2

### Patch Changes

- cfa94df: Make the workspace graph-first and usable on narrow viewports.

## 0.21.1

### Patch Changes

- 1542bf9: Report anonymous bulk-analysis progress without changing the workspace canvas layout, and keep safe repository diagnostics visible during incomplete analysis.

## 0.21.0

### Minor Changes

- cd39622: Select GitHub workspace repositories directly from the live UI with progressive graph updates.

## 0.20.0

### Minor Changes

- 61411ec: Expose authenticated workspace inventory and progressive repository-selection HTTP endpoints.

## 0.19.2

### Patch Changes

- 9a6cf29: chore: add canonical repository metadata

## 0.19.1

### Patch Changes

- 2488aa7: Replace PostgreSQL-backed GitHub OAuth storage with encrypted, short-lived host-only cookies.

## 0.19.0

### Minor Changes

- 65a104f: Prepare server-side GitHub OAuth sign-in with secure opaque sessions and ZORA account controls.

## 0.18.2

### Patch Changes

- dcef085: Restore explicit GitHub repository selection before multi-repository materialization.

## 0.18.1

### Patch Changes

- 7d1c237: Migrate the web application to published ZORA web package imports.

## 0.18.0

### Minor Changes

- 4dd7e9a: Assign stable, theme-aware colors to selected repositories in multi-project graph workspaces.

## 0.17.0

### Minor Changes

- 95c288d: Visualize serialized Rules dependency plans and execution evidence in the Atlas Rules workspace panel.

## 0.16.0

### Minor Changes

- 65f6156: Add multi-repository GitHub workspaces for owner sources.

## 0.15.2

### Patch Changes

- 27cb86f: Preserve visible compound descendants and their internal dependency edges when selecting a group.

## 0.15.1

### Patch Changes

- 1eba7cc: Run Atlas TypeScript and React specs with Bun-native Testosterone coverage without direct tsx or c8 dependencies.

## 0.15.0

### Minor Changes

- eb3263b: Accept validated local source JAR archives as analysis input.

## 0.14.3

### Patch Changes

- cc1578e: Consume canonical Utility selection behavior when synchronizing repeated TreeView and GraphView activation.

## 0.14.2

### Patch Changes

- e3cdf9e: Visually distinguish owner-declared nested workspace roots in dependency graphs.

## 0.14.1

### Patch Changes

- e7f9d59: Publish the corrected Atlas CLI documentation for the available `--offline` export.

## 0.14.0

### Minor Changes

- e1d3029: Manage the manifest-declared local online environment through the released Infra lifecycle.

## 0.13.1

### Patch Changes

- 00b0fa7: Bundle the real Atlas React and ZORA workspace into offline HTML exports.

## 0.13.0

### Minor Changes

- 46e0b5b: Unify online and embedded workspace rendering through validated, versioned Atlas snapshots.

## 0.12.1

### Patch Changes

- 0b00743: Migrate the Atlas capability catalog to the current capability APIs.

## 0.12.0

### Minor Changes

- c73d7a3: Publish the Atlas CLI capability catalog through the `@ankhorage/atlas/capabilities` subpath.

## 0.11.0

### Minor Changes

- da31483: Migrate the Atlas web application to the canonical Ankhorage manifest, ZORA app shell, and dependency graph API action.

## 0.10.0

### Minor Changes

- c4a94e5: Add self-contained offline HTML reports for captured Atlas audits.

## 0.9.2

### Patch Changes

- f298d88: Keep project-tree expansion local so opening or closing folders never changes graph navigation.
- 5af6b1f: Restore synchronized TreeView and GraphView multi-selection across desktop modifiers and touch input.

## 0.9.1

### Patch Changes

- b306ab5: Keep architecture detection out of the Rules sidebar and refine workspace navigation using existing ZORA primitives.

## 0.9.0

### Minor Changes

- 376fb17: Add a thin Gradle plugin adapter for Java and Kotlin projects that runs the canonical Atlas audit contract from Gradle verification tasks.
- 8f3a681: Add Ankh audit/view/export commands and local or GitHub repository project sources.
- e5013e0: Rename the package and Ankh provider to Atlas, expose the canonical `audit`, `inspect`, and `export` commands, accept GitHub `owner/repository` shorthand, and add JSON/CSV export format selection.

### Patch Changes

- 9c7d4ce: Rename the hosted page metadata from Package Visualizer to Atlas.
- f873975: Restore exact Explorer row selection, independent folder navigation, and Home-only root scope fallback.
- 367202e: Load `ankhorage/atlas` as the hosted viewer default when no local project environment is configured, while preserving explicit browser-source and local-environment precedence.
- 76748fc: Upgrade Next.js to 16.3.8 for the latest security fixes.
- ac67251: Use one ZORA repository input, accept owner/repository shorthand in the browser, and remove the
  separate GitHub ref syntax in favor of normal GitHub revision URLs.
- 3ab9804: Bootstrap Paradox documentation, complete public package metadata, and fix authenticated ZORA materialization during releases.
- c7f185b: Publish Atlas from the merged `main` branch through npm Trusted Publishing and declare the canonical source repository in package metadata.
- 53e4a4a: Synchronize GraphView and TreeView through one logical workspace selection, including structural descendant resolution.

## v0.7.7 (alpha)

- Improve testing engine

## v0.7.4 (alpha)

- Add Kotlin support

## v0.6.0 (alpha)

- Add Delphi support

## v0.5.0 (alpha)

- Add Python support

## v0.4.0 (alpha)

- Add C++ support

## v0.3.0 (alpha)

- Add Java, TypeScript & JavaScript support
- Auto-detect project language
- Visualize project using Cytoscape
