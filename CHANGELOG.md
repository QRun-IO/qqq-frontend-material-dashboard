# Changelog

All notable changes to QQQ Frontend Material Dashboard will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **A create that would have to carry a value for a field that is not editable is refused, before anything is sent.** A new record can be given a value by a `#/defaultValues=` link, or by the "Add new" of a child record list, which gives the child the key of its parent and any values copied from the parent (`defaultValuesForNewChildRecordsFromParentFields`). Where such a value is for a field that is not editable, the form shows the reason in place of its inputs (`<Table> cannot be created from here: <Field> is not editable.`), and nothing is sent or saved. Before, the form sent the value: a backend that holds a person's save to a field's `isEditable` refused the save, and one that does not stored the value.
  - "Add new" on a child record list is shown but not offered where the form would refuse, and gives the same reason on hover.
  - **Check your tables:** a table whose records are added from their parent's screen needs the field that joins them to the parent to be editable in the meta data. The form still shows it disabled, as it always did. Children that are managed in the parent's form and sent with it (`manageAssociationName`) need nothing, because the backend joins them to their parent; there, "Add new" is not offered only where the new child would be given a value copied from the parent for a field that is not editable.
  - No value, blank text and the field's own default are not such values: nothing has to be sent for the record to have them.
- **A copy says what it did not copy, and is refused where it could not be saved.** A copy does not take the values of the record it is made from for fields that are not editable (see Fixed). The form now names those fields (`Not copied, because it is not editable: Status.`); the key, `createDate` and `modifyDate` are not named, since a new record never has those from another. A copy that cannot be saved without such a value (the field is required, and the record has a value for it that is not the field's own default) is refused with the reason (`<Table> cannot be copied: <Field> is not editable, and a copy cannot be saved without it.`), and nothing is sent.

### Fixed
- **A field that is not editable is no longer sent when a record is saved.** A backend that holds a person's save to a field's `isEditable` refuses a save that sets such a field (400, `<Label> cannot be set.` / `<Label> cannot be changed.`), which made every Copy of a record in a table with such fields fail; an edit only worked because it sent the stored values back unchanged. Now:
  - *Copy* starts from the values a person may set: not the source record's key, nor its values for fields that are not editable. Those fields are not on the form (as on a create) and are not sent.
  - *Edit and create* send only the fields a person may set, not the whole record. An edit still shows a field that is not editable read-only, with its value. Child records sent with their parent carry their key and what a person may set.
  - A field is not editable only when its meta data says so (`isEditable: false`). A field whose meta data does not say (an older backend) is sent as it always was.
  - *Bulk edit* does not offer a field that is not editable.
  - When the backend refuses a save and names a field (`fieldErrors`, or the label in the message of the legacy data routes), its message is shown by the field as well as at the top of the form. The message of the legacy data routes names a field by its label only, so where two fields that are not editable share a label it is shown by both.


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
