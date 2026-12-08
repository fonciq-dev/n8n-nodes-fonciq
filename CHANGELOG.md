# Changelog

## 0.2.2

- Fields each operation needs are now marked required; optional ones (Registre account, cadastre, watch lot filter) moved to Additional Fields.
- Lot lookup asks whether to look up by lot number, address or matricule.
- Publishing uses npm trusted publishing (OIDC).

## 0.2.0

- Paid document orders with a required confirmation switch: request a property index, a deed, or a cadastral plan. The order is sent only when the switch is on.
- All node and documentation text is in English.

## 0.1.0

- Initial community node: Fonciq API credential, action node, and polling triggers.
