# Changelog

The list of commits in this changelog is automatically generated in the release process.
The commits follow the Conventional Commit specification.

## [0.6.1] - 2026-12-17

### 🚀 Features

- Pin to latest version (#142)
- Pin Taskfile version (#139)
- Pin internal workflows (#140)
- Support SHAKE output size (#136)

### 🐛 Bug Fixes

- Key format and tests (#141)

### 📚 Documentation

- Readme and package updates (#143)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.6.1
- Bump version to v0.6.1-rc.0

## [0.6.0] - 2026-11-30

### 🚀 Features

- Add buf CLI tool for code generation (#116)
- Sign verify data (#114)
- Payload size limits from protobuf (#109)
- Message size limits / fix: protobuf mock (#95)

### 🐛 Bug Fixes

- Only update minor/patch (#110)
- Npm dependabot increase strategy (#107)

### 🚜 Refactor

- Spec changes & key formatting (#131)
- [**breaking**] Protobuf update, new test structure (#128)
- Protobuf definitions update (#122)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.6.0
- Bump version to v0.6.0-rc.0
- *(submodule)* Bump protobuf from `20f6677` to `fa5e431` (#124)
- *(packages)* Bump the npm-dependencies group across 1 directory with 15 updates (#115)
- Set schedule to sunday (#112)
- Added dependabot config for npm packages (#96)

## [0.5.0] - 2026-08-26

### 🚀 Features

- Encrypt decrypt data (#93)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.5.0
- Bump version to v0.5.0-rc.0

## [0.4.2] - 2026-08-14

### 🚀 Features

- Add dependabot submodule check (#89)

### 🚜 Refactor

- Bigint validity (#90)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.4.2
- Bump version to v0.4.2-rc.0

## [0.4.1] - 2026-08-03

### ⚙️ Miscellaneous Tasks

- Bump version to v0.4.1
- Bump version to v0.4.1-rc.0
- Updated packages, override tslib (#88)

## [0.4.0] - 2026-07-24

### 🚀 Features

- [**breaking**] Protobuf hash sign (#82)
- Input validations and fixes (#81)
- Added configurable initial retry (#77)
- Circuit breaker tests and configuration updates (#75)

### 🐛 Bug Fixes

- Limit create-github-app-token permissions (#79)

### 🚜 Refactor

- Rename hash API references to hash data (#84)
- Rename sign API references to sign certificate (#83)

### 📚 Documentation

- Added documentation for retry policy and circuit breaker options (#76)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.4.0
- Bump version to v0.4.0-rc.0

## [0.3.0] - 2026-06-08

### 🚀 Features

- Circuit breaker (#73)
- Add license check (#69)
- Add dependabot config (#63)
- Added git hash to version (#64)
- Version number (#62)

### 🐛 Bug Fixes

- Adjust permissions for npm version bump (#74)

### 🚜 Refactor

- Conf and protobuf (#72)
- Adjust workflow files (#66)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.3.0
- Bump version to v0.3.0-rc.0
- Pkg updates (#68)

## [0.2.3] - 2026-04-24

### ⚙️ Miscellaneous Tasks

- Bump version to v0.2.3
- Bump version to v0.2.3-rc.0
- Updated uuid dependency (#59)

## [0.2.2] - 2026-04-20

### 🚀 Features

- CorrelationId (#54)
- Add workflow lint (#52)
- Use hash tagged actions, fix lint issues (#51)

### 🐛 Bug Fixes

- Remove persistent false setting (#58)
- Refactor workflow lint action (#55)
- Adjust permissions for nightly workflow (#56)

### 🧪 Testing

- Added tests for better coverage (#53)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.2.2
- Bump version to v0.2.2-rc.0
- Tsconfig node update (#57)
- Bump version to v0.2.1

## [0.2.1] - 2026-04-08

### 🐛 Bug Fixes

- Added id-token permission (#49)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.2.1-rc.0
- Update dependency (#50)

## [0.2.0] - 2026-03-31

### 🚀 Features

- Added npmjs publish workflow (#48)
- Add nightly security scan (#44)
- Using tsdown to support CommonJS (#43)

### 🚜 Refactor

- Client harmonization (#46)
- Adjust npm version (#45)

### ⚙️ Miscellaneous Tasks

- Bump version to v0.2.0
- Bump version to v0.2.0-rc.0
- Update actions to latest versions for Node 24 support (#47)

## [0.1.1-rc.0] - 2026-03-11

### 🚀 Features

- Version bump (#39)
- Added npm action to publish to github packages (#33)
- Otel tracing (#31)
- Server benchmark (#30)
- Added gRPC retry policy via service config (#29)
- [**breaking**] Validity timestamps (#27)
- Added default unknown health status when server is not reachable (#26)
- Implementation of status requests (#24)

### 🐛 Bug Fixes

- Moved checkout to workflow (#42)
- Npm version bump (#41)
- Added app token to workflow (#40)
- Renamed health status method name (#25)

### 🚜 Refactor

- Changed socket path (#38)
- Adjust Task setup (#28)

### 📚 Documentation

- Added installation instructions for the npm package (#34)

### ⚡ Performance

- Updated retry config (#37)

### ⚙️ Miscellaneous Tasks

- Bump version to 0.1.1-rc.0
- Updates (#36)
- Protobuf ref updated (#32)

## [0.1.0] - 2025-12-02

### 🚀 Features

- Adjust workflow files and remove local config files (#21)
- Add git-cliff for changelog generation (#16)
- The deployment loop is now configurable via CLI arguments. (#10)
- Added retry mechanism for the client library (#9)
- Added CLI support to define subject through flag (#8)
- New md rules
- Added MD pipeline, small fix to node
- Add security file
- Code migration

### 🐛 Bug Fixes

- Cli commands are supplied separately (#19)
- Docker update and test app improvements (#14)
- Removed SN examples (#11)
- Added clean task to clean the transpiled files
- Added ci task to the README
- Added vulnerability check and ci tasks
- Updated the README to use the task command for Taskfile
- Added apt-get update to the tools task
- Added missing newlines
- Added missing newlines
- Addded test, lint and format wrapper tasks
- Updated the README to reflect the changes
- Updated the dist files and formatting
- Updated the dist files and formatting
- [**breaking**] Cli.js now using argparse, removed redundant checks
- [**breaking**] Updated packages, introduced Taskfile and relocated scripts
- Updated pre-commit to track only selected files
- Added the protobuf submodule
- Small changes to package
- Small fixes to Readme
- Added clean protobuf
- Deleted all submodules
- Modified submodules
- Added md rules
- Quick fix to security
- Small fix to Readme
- Small fix to reuse
- Small fixes to reuse
- Small fixes to reuse and security
- Minor fixes to Readme

### 🚜 Refactor

- Removed cli test app from lib (#23)
- Adjust sign certificate task for new CSR and CA cert (#20)
- Adjust build task (#18)
- Adjust signing command in taskfile to store certificate response (#15)
- Changed CLI signing parameters to be flags (#13)

### 📚 Documentation

- Added conventional commits section (#12)
