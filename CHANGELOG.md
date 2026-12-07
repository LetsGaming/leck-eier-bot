# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.1] - 2026-12-07

### Fixed

- Dashboard users with an expired session or without access return to the login page instead of seeing "Nicht authentifiziert" on every panel.

## [1.0.0] - 2026-12-04

First release. A Discord bot written in TypeScript, backed by SQLite and deployable with Docker.

### Added

- Birthday tracking from an announcement message and daily birthday posts with a configurable template.
- Reaction role panels with toggle, unique and verify modes.
- Events with templates, deferred publishing, attendance, conflict detection, temporary group voice channels and automatic channel cleanup.
- Moderation and utility slash commands, member search and leave notifications.
- Optional web dashboard with Discord login, per-feature access control, a moderator tier, temporary grants, read-only API tokens and an audit log.
