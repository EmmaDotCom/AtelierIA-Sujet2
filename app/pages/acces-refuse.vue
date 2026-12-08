<!-- Page affichée quand le rôle connecté ne permet pas d'ouvrir la page demandée (voir REGLES dans app/utils/acces.js). -->
<script setup>
import { useHead } from "#imports";
import { useSession } from "~/composables/useSession.js";
import { LIBELLES_ROLE } from "~/utils/roles.js";

useHead({ title: "Accès refusé" });
const { role } = useSession();
</script>

<template>
    <AppCard titre="Accès refusé" data-testid="acces-refuse">
        <p>Votre rôle ({{ LIBELLES_ROLE[role] }}) ne permet pas d'ouvrir cette page.</p>
        <AppButton to="/tableau-de-bord">Retour au tableau de bord</AppButton>
    </AppCard>
</template>
