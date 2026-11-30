# LURANIA Admin

Interface d'administration séparée de la boutique LURANIA.

## Stack
- React + Vite
- Supabase Auth et RLS
- Edge Function sécurisée : `admin-overview`
- Déploiement GitHub Pages via Actions

## Développement local
```bash
npm install
npm run dev
```

Le projet contient déjà l'URL Supabase LURANIA et la clé **publishable** (clé publique destinée au navigateur). Les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` peuvent les remplacer si nécessaire.

## Accès administrateur
Seuls les comptes dont le claim JWT fiable `app_metadata.role` vaut `admin` peuvent se connecter. Le rôle doit être attribué côté serveur par le propriétaire du projet. Le frontend n'utilise jamais `user_metadata` pour autoriser l'accès.

## Modules
- Vue générale et chiffre d'affaires
- Produits et publication
- Commandes et mise à jour de statut (le statut payé reste réservé au webhook de paiement)
- Stock
- Coupons
- Expéditions et suivi
- Fichiers numériques dans le bucket privé `digital-deliveries`
- Clients et journal d'administration

## Sécurité et étapes encore nécessaires
- Ne jamais placer la clé `service_role` ou une clé secrète dans le navigateur.
- Les fichiers numériques restent privés; la génération de liens de téléchargement client doit passer par un endpoint serveur après paiement confirmé.
- Le fournisseur de paiement et le fournisseur d'e-mail doivent être choisis avant d'activer l'encaissement et l'envoi automatique.
- La première adresse e-mail administrateur doit être communiquée au propriétaire pour attribuer le rôle via Supabase Auth.
