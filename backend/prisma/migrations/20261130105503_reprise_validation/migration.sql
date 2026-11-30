-- Les apporteurs créés par l'agence avant l'ajout de la date de validation sont réputés validés à leur création.
UPDATE "Apporteur" SET "valideLe" = "creeLe" WHERE "valideLe" IS NULL AND NOT "inscriptionLibre";
