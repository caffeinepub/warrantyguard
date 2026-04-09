# Regression Testing Checklist

This document provides a comprehensive checklist for manual regression testing of the Warranty Management System.

## Integrations Page - Import Flow

### File Selection and Analysis
- [ ] Navigate to Integrations page
- [ ] Click "Import" button
- [ ] Select a valid CSV file with Russian/English headers
- [ ] Verify file analysis completes without errors
- [ ] Verify Preview dialog opens automatically
- [ ] Check that column mappings are displayed with confidence levels
- [ ] Verify sample data preview shows first 5 rows correctly

### Column Mapping Verification
- [ ] Review auto-detected column mappings
- [ ] Change at least 3 column mappings manually using dropdowns
- [ ] Verify dropdown options show all available columns
- [ ] Verify sample values update when mapping changes
- [ ] Click "Confirm Mappings" button
- [ ] Verify confirmation message appears
- [ ] Verify "Start Integration" button becomes enabled

### Import Execution
- [ ] Click "Start Integration" button
- [ ] Verify Preview dialog closes
- [ ] Verify progress indicators appear on Import tab
- [ ] Monitor progress through all batches
- [ ] Verify processing speed and time remaining update
- [ ] Wait for import completion
- [ ] Verify Results dialog opens automatically
- [ ] Review success/failure/duplicate counts
- [ ] Check validation errors section (if any)
- [ ] Close Results dialog

### Dialog Stability Test (Critical)
- [ ] Open Import dialog
- [ ] Close Import dialog without selecting file
- [ ] Open Import dialog again
- [ ] Select file and wait for Preview dialog
- [ ] Close Preview dialog
- [ ] Open Import dialog again
- [ ] Select same file
- [ ] Confirm mappings and start integration
- [ ] Wait for Results dialog
- [ ] Close Results dialog
- [ ] **Verify NO console errors during entire flow**
- [ ] **Verify NO "insertBefore" errors in console**

## Equipment Page - Filtering and Sorting

### Basic Filtering
- [ ] Navigate to Equipment page
- [ ] Open Filters panel
- [ ] Enter text in "Name" filter
- [ ] Verify table updates immediately
- [ ] Clear "Name" filter
- [ ] Select a supplier from dropdown
- [ ] Verify table filters correctly
- [ ] Select a department from dropdown
- [ ] Verify combined filters work
- [ ] Click "Clear All Filters" button
- [ ] Verify all filters reset

### Select Component Stability
- [ ] Open Supplier dropdown
- [ ] Close without selecting
- [ ] Open Supplier dropdown again
- [ ] Select an option
- [ ] Open Department dropdown
- [ ] Select an option
- [ ] Open Contract dropdown
- [ ] Select an option
- [ ] Open Warranty Status dropdown
- [ ] Select an option
- [ ] **Verify NO console errors**
- [ ] **Verify all dropdowns remain functional**

### Sorting Functionality
- [ ] Click "ID" column header
- [ ] Verify ascending sort indicator appears
- [ ] Click "ID" column header again
- [ ] Verify descending sort indicator appears
- [ ] Click "ID" column header third time
- [ ] Verify sort clears
- [ ] Sort by "Name" column (ascending)
- [ ] Sort by "Model" column (descending)
- [ ] Sort by "Serial Number" column
- [ ] Sort by "Department" column
- [ ] Sort by "Depart Date" column
- [ ] **Verify sorting works correctly for all column types**
- [ ] **Verify NO console errors during sorting**

### Combined Filters and Sorting
- [ ] Apply Name filter
- [ ] Apply Supplier filter
- [ ] Sort by Model (ascending)
- [ ] Verify results are both filtered AND sorted
- [ ] Change sort to descending
- [ ] Add Department filter
- [ ] Verify all filters + sort work together
- [ ] Click "Clear All Filters"
- [ ] Verify both filters and sort are cleared

## Equipment Page - CRUD Operations

### Add Equipment
- [ ] Click "Add Equipment" button
- [ ] Fill all required fields
- [ ] Select contract from dropdown
- [ ] Save equipment
- [ ] Verify success toast appears
- [ ] Verify new equipment appears in table

### Edit Equipment
- [ ] Click edit icon on any equipment
- [ ] Modify several fields
- [ ] Change contract selection
- [ ] Save changes
- [ ] Verify success toast appears
- [ ] Verify changes reflected in table

### Delete Equipment
- [ ] Click delete icon on any equipment
- [ ] Confirm deletion
- [ ] Verify success toast appears
- [ ] Verify equipment removed from table

## Contracts Page

### Contract Management
- [ ] Navigate to Contracts page
- [ ] Click "Add Contract" button
- [ ] Fill contract details
- [ ] Save contract
- [ ] Verify contract appears in table
- [ ] Click on contract to view details
- [ ] Verify equipment count is correct
- [ ] Edit contract
- [ ] Delete contract (should fail if equipment exists)
- [ ] **Verify NO console errors**

## Error Boundary Testing

### Forced Error Test
- [ ] Open browser DevTools console
- [ ] Navigate to any page
- [ ] Trigger a deliberate error (if test mode available)
- [ ] Verify Error Boundary catches the error
- [ ] Verify English fallback UI appears
- [ ] Verify error message is displayed
- [ ] Click "Reload Page" button
- [ ] Verify page reloads successfully
- [ ] **Verify error was logged to console with component stack**

## Cross-Browser Testing

Repeat critical flows in:
- [ ] Chrome/Chromium
- [ ] Firefox
- [ ] Safari (if available)
- [ ] Edge

## Console Error Monitoring

Throughout ALL tests above:
- [ ] Monitor browser console continuously
- [ ] Document any errors that appear
- [ ] Pay special attention to:
  - "insertBefore" errors
  - "Node is not a child" errors
  - React warnings
  - Portal-related errors
  - Select component errors

## Performance Checks

- [ ] Import file with 1000+ rows
- [ ] Verify batch processing completes
- [ ] Verify UI remains responsive
- [ ] Filter large equipment list (500+ items)
- [ ] Verify filtering is instant
- [ ] Sort large equipment list
- [ ] Verify sorting completes quickly

## Notes

- Any test that fails should be documented with:
  - Steps to reproduce
  - Expected behavior
  - Actual behavior
  - Console errors (if any)
  - Screenshots (if applicable)

- Critical failures (blocking user workflows):
  - Dialog rendering errors
  - Data loss during import
  - Unable to save/edit equipment
  - Application crashes

- Non-critical issues:
  - Minor UI glitches
  - Slow performance (but functional)
  - Missing translations
  - Cosmetic issues
