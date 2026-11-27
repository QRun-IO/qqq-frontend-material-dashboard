# Changelog

All notable changes to QQQ Frontend Material Dashboard will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- Sharing a record with a recipient whose id contains a colon (e.g. `user:sample:bob`) keeps the whole id; only the first colon separates the audience type from the id (QRun-IO/qqq#444).
- Report preview no longer crashes when the grid's synthetic selection column (or any column without field metadata) is reconciled into the query columns (QRun-IO/qqq#445).
- A widget that cannot render its payload now shows an error in its own card instead of blanking the page; empty `html`, `composite`, `multiStatistics` and `stepper` widgets show an empty state instead of a loading skeleton forever; `multiStatistics`, `smallLineChart` and `barChart` widgets show the load error (QRun-IO/qqq#553).
- A widget's dropdown/date-picker selections are stored and restored when its metadata sets `storeDropdownSelections`, not only inside a parent widget (QRun-IO/qqq#554).
- `InputFieldBlock`'s label targets the generated id of its input, so the label names and focuses it (QRun-IO/qqq#556).
- A parent widget's selected tab is restored after a page refresh, once the tab layout has loaded; a saved tab that no longer exists is ignored (QRun-IO/qqq#559).
- The US map widget plots the markers it is given (`mapMarkerList`) instead of three fixed demo locations; with none, it shows none (QRun-IO/qqq#560).
- Section headers show a help icon with a tooltip when the section has help content for the screen (`hasHelpContent(section.helpContents, helpRoles)`), as field-level help does: on the record view (`VIEW_SCREEN`, `READ_SCREENS`, `ALL_SCREENS`) and on the create and edit forms (`INSERT_SCREEN`/`EDIT_SCREEN`, `WRITE_SCREENS`, `ALL_SCREENS`), for field sections, the first (T1) section beside the page title, and widget sections. A widget section's help shows on the widget's own label, and a widget with its own label help keeps it (#144).


## [0.35.0] - 2025-12-29

### Changed
- Upgraded to Java 21
- Updated qqq-orb to 0.5.0 for Java 21 CI support
- Updated qqq.version dependency to 0.35.0
- Updated license to AGPL-3.0 with QRun-IO copyright

### Added
- Row builder widget with drag & drop reordering support
- Field-as-widget adornment support for custom field UI rendering
- Path-agnostic SPA support for multiple hosting paths
- OAuth2 authentication flow with dynamic base path support
- Pluggable themes design documentation

### Fixed
- Boolean equals-false filter being lost when saved as a view
- Null pointer when setting up grid column models without table path
- Query operator labels showing inaccurate 'or equals' text
- Record sidebar min-height to prevent shrinking on short screens

## [0.25.0] - 2025-05-20

### Added
- OAuth2 authentication module
- Banner support for system-wide notifications
- Query-param default process values as JSON object
- Min/max input record validation alerts for processes

### Changed
- Refactored authentication handling to pass metadata into App
- Improved goto dialog behavior for empty string fields

### Fixed
- Goto fields quick bug fix
- Full-width file upload adornment for lg-size fields

## [0.24.0] - 2025-03-06

### Added
- SFTP and headless bulk load support
- Dynamic URL support for blob downloads
- Field column width support on view and edit forms
- Default values for new child records from parent fields
- Filter JSON field improvements with preview

### Changed
- Removed textTransform="capitalize" from page headers
- Added LONG to types that get numeric operators

### Fixed
- Blob download URLs when not using dynamic URL
- Child record dashboard widget force reload on removal

## [0.23.0] - 2024-11-22

### Added
- Mobile-first UI/UX improvements
- Ad-hoc composite/block widgets
- Non-linear process flow support
- Child record widget data display
- Generate labels POC

### Changed
- Updated block widget rendering for Android app compatibility
- Added proxy for /qqq/* versioned middleware
- Improved next/submit handling for validation screens

### Fixed
- Filter-as-widget dropping possible-value fields with defaultFilter
- Non-blob file downloads in value utils

## [0.22.0] - 2024-09-04

### Added
- Query filter widget preview functionality
- Timezone conversion for date formatting

### Changed
- Default operator for DATE fields changed to equals
- Added tabular-nums font variant for counting numbers

### Fixed
- Possible value filter bug with use-case handling
- Date query bugs with timezone conversion

## [0.21.0] - 2024-08-23

- Initial tracked release
