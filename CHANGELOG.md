# Changelog

All notable changes to QQQ Frontend Material Dashboard will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **A create that would have to carry a value for a field that is not editable is refused, before anything is sent.** A new record can be given a value by a `#/defaultValues=` link, or by the "Add new" of a child record list, which gives the child the key of its parent and any values copied from the parent (`defaultValuesForNewChildRecordsFromParentFields`). Where such a value is for a field that is not editable, the form shows the reason in place of its inputs (`<Table> cannot be created from here: <Field> is not editable.`), and nothing is sent or saved. Before, the form sent the value: a backend that holds a person's save to a field's `isEditable` refused the save, and one that does not stored the value.
  - "Add new" on a child record list is shown but not offered where the form would refuse. The same reason is text beside the button; the button stays in reach of the keyboard, is marked as not available, and is described by the reason for a screen reader.
  - **Check your tables:** a table whose records are added from their parent's screen needs the field that joins them to the parent to be editable in the meta data. The form still shows it disabled, as it always did. Children that are managed in the parent's form and sent with it (`manageAssociationName`) need nothing, because the backend joins them to their parent; there, "Add new" is not offered only where the new child would be given a value copied from the parent for a field that is not editable.
  - No value, blank text and the field's own default are not such values: nothing has to be sent for the record to have them.
  - The primary key is not such a field. A backend takes the key of a new record from a person, so a create that is opened with its key is sent with it.
- **A copy of a record that has a value for a field that is not editable is refused.** A copy does not take the values of the record it is made from for fields that are not editable (see Fixed), so the new record would be saved without them: a child without the record it belongs to, an order without its status. Where the record has such a value (not blank, and not the field's own default), the copy is refused with the reason, whether the field is required or not (`<Table> cannot be copied: <Field> is not editable, and a copy would be saved without it.`), and nothing is sent. A copy of a record whose fields that are not editable are all blank or hold their own default works as before.
  - **Check your tables:** a copy is not refused for the key, nor for `createDate` and `modifyDate`, which a backend sets itself on every insert. The meta data does not say which fields a backend sets that way, so they are known by those names: a table that keeps such a date under another name, in a field that is not editable, has its copies refused, with the field named.
  - A file is not copied either: a form holds where a stored file is read from, not the file. The form of a copy now names the files the copy does not have (`Not copied: <Field>. A copy does not have the file of the record it is made from.`).
- **A save is refused when something other than the person changed a field that is not editable.** A form adjuster, a field rule or a widget can put a value into a field that the form does not send. The save used to be reported as a success without that value. Now the form says so above its fields as soon as it holds such a value (`<Table> cannot be saved: <Field> is not editable, and this form changed it.`), and a save is refused; nothing is sent. The stored value handed back written another way (a number with other zeros, other line endings, JSON in another order, a date-time to the minute) is not a change. A field that a form adjuster turned into an input is sent, as before.

### Fixed
- **A field that is not editable is no longer sent when a record is saved.** A backend that holds a person's save to a field's `isEditable` refuses a save that sets such a field (400, `<Label> cannot be set.` / `<Label> cannot be changed.`), which made every Copy of a record in a table with such fields fail; an edit only worked because it sent the stored values back unchanged. Now:
  - *Copy* starts from the values a person may set: not the source record's key, nor its values for fields that are not editable. Those fields are not on the form (as on a create) and are not sent.
  - *Edit and create* send only the fields a person may set, not the whole record. An edit still shows a field that is not editable read-only, with its value. Child records sent with their parent carry their key and what a person may set.
  - A field is not editable only when its meta data says so (`isEditable: false`). A field whose meta data does not say (an older backend) is sent as it always was.
  - *Bulk edit* does not offer a field that is not editable.
  - A create that is opened with the key of the new record did not open when its form shows a child record list: the list was asked for the children of that key. The key a new record is given is no longer handed to the form's widgets.
  - A copy, and a create opened with a value for a date-time, lost a date-time that the person did not change: an untouched date-time was left out of every save, which is right only for an update, where the stored value stays. A new record is now sent with it, to the minute.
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
