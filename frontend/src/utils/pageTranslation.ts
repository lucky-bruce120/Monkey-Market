type Locale = 'en' | 'fr' | 'rw';

// Exact interface-copy translations used by the page-wide pass. User-created
// product/store content and personal data are intentionally left untouched.
const phrases: Record<Exclude<Locale, 'en'>, Record<string, string>> = {
  fr: {
    'the global marketplace': 'La place de marché mondiale',
    'shop smart.': 'Achetez malin.', 'trade global.': 'Commercez dans le monde entier.',
    'explore products': 'Découvrir les produits', 'shop flash deals': 'Voir les offres flash',
    'buyer protection': 'Protection acheteur', 'ships worldwide': 'Livraison dans le monde entier',
    'easy returns': 'Retours faciles', 'shop by category': 'Acheter par catégorie',
    'find exactly what you need, faster.': 'Trouvez rapidement ce qu’il vous faut.',
    'view all': 'Tout voir', 'flash deals': 'Offres flash',
    'limited quantities. prices return to normal when the timer ends.': 'Quantités limitées. Les prix reviennent à la normale à la fin du compte à rebours.',
    'see all deals →': 'Voir toutes les offres →', 'featured products': 'Produits à la une',
    'handpicked for quality and value.': 'Sélectionnés pour leur qualité et leur prix.',
    'sell on monkey market': 'Vendre sur Monkey Market',
    'reach shoppers worldwide with your own storefront, analytics and payouts.': 'Touchez des acheteurs du monde entier avec votre boutique, vos statistiques et vos paiements.',
    'start selling free': 'Commencer à vendre gratuitement', 'best sellers': 'Meilleures ventes',
    'what shoppers are loving right now.': 'Les articles préférés des acheteurs.',
    'new arrivals': 'Nouveautés', 'fresh finds from our sellers.': 'Les dernières trouvailles de nos vendeurs.',
    'recently viewed': 'Récemment consultés', 'pick up where you left off.': 'Reprenez là où vous en étiez.',
    'shop all products': 'Tous les produits', 'discover great value from verified sellers worldwide.': 'Découvrez les offres de vendeurs vérifiés du monde entier.',
    'showing all products': 'Tous les produits', 'recommended': 'Recommandés',
    'price: low to high': 'Prix croissant', 'price: high to low': 'Prix décroissant',
    'newest': 'Plus récents', 'top rated': 'Mieux notés', 'best selling': 'Meilleures ventes',
    'biggest discount': 'Plus fortes réductions', 'no products found': 'Aucun produit trouvé',
    'try removing some filters or searching for something else.': 'Essayez de retirer des filtres ou de rechercher autre chose.',
    'browse all products': 'Parcourir tous les produits', 'search products': 'Rechercher des produits',
    'product not found': 'Produit introuvable', 'back to shop': 'Retour à la boutique',
    'add to cart': 'Ajouter au panier', 'buy now': 'Acheter maintenant', 'quantity': 'Quantité',
    'out of stock': 'Rupture de stock', 'in stock': 'En stock', 'read reviews': 'Lire les avis',
    'message seller': 'Contacter le vendeur', 'visit store': 'Visiter la boutique',
    'description': 'Description', 'specifications': 'Caractéristiques', 'reviews': 'Avis', 'shipping': 'Livraison',
    'sign in': 'Se connecter', 'sign out': 'Se déconnecter', 'create account': 'Créer un compte',
    'welcome back': 'Bon retour', 'email address': 'Adresse e-mail', 'password': 'Mot de passe',
    'first name': 'Prénom', 'last name': 'Nom', 'country': 'Pays', 'currency': 'Devise',
    'language': 'Langue', 'choose a language': 'Choisissez une langue', 'customer': 'Client', 'seller': 'Vendeur',
    'customer account': 'Compte client', 'seller account': 'Compte vendeur', 'my profile': 'Mon profil',
    'my orders': 'Mes commandes', 'messages': 'Messages', 'wishlist': 'Favoris', 'cart': 'Panier',
    'shopping cart': 'Panier', 'your cart is empty': 'Votre panier est vide',
    'start shopping': 'Commencer vos achats', 'continue shopping': 'Continuer vos achats',
    'order summary': 'Récapitulatif de la commande', 'subtotal': 'Sous-total', 'discount': 'Réduction',
    'total': 'Total', 'proceed to checkout': 'Passer au paiement', 'secure checkout · buyer protection included': 'Paiement sécurisé · protection acheteur incluse',
    'seller accounts cannot place orders.': 'Les comptes vendeur ne peuvent pas passer de commande.',
    'checkout': 'Paiement', 'back to cart': 'Retour au panier', 'complete your payment': 'Finaliser votre paiement',
    'send': 'Envoyer', 'write a message…': 'Écrire un message…', 'no conversations yet': 'Aucune conversation',
    'select a conversation': 'Choisissez une conversation', 'view product': 'Voir le produit',
    'no messages yet. say hello!': 'Aucun message. Dites bonjour !',
    'open a product and message its seller to start a chat.': 'Ouvrez un produit et contactez le vendeur pour démarrer une conversation.',
    'seller center': 'Espace vendeur', 'seller account · seller center': 'Compte vendeur · Espace vendeur',
    'overview': 'Vue d’ensemble', 'products': 'Produits', 'orders': 'Commandes', 'inventory': 'Stock',
    'payouts': 'Versements', 'promotions': 'Promotions', 'customers': 'Clients', 'transactions': 'Transactions',
    'store settings': 'Paramètres de la boutique', 'new product': 'Nouveau produit', 'create product': 'Créer un produit',
    'edit': 'Modifier', 'delete': 'Supprimer', 'save changes': 'Enregistrer les modifications', 'cancel': 'Annuler',
    'product name': 'Nom du produit', 'product image': 'Image du produit', 'upload image': 'Importer une image',
    'quantity available': 'Quantité disponible',
    'create your account': 'Créer votre compte', 'already a member?': 'Vous avez déjà un compte ?',
    'forgot password?': 'Mot de passe oublié ?', 'open your store': 'Ouvrir votre boutique',
    'create store': 'Créer la boutique', 'notifications': 'Notifications', 'profile': 'Profil',
    'home': 'Accueil', 'shop': 'Boutique', 'all products': 'Tous les produits',
    'free shipping': 'Livraison gratuite', 'fast, tracked delivery': 'Livraison rapide avec suivi',
    'secure payments': 'Paiements sécurisés', 'verified marketplace': 'Place de marché vérifiée',
    '24/7 support': 'Assistance 24 h/24 et 7 j/7',
    'customer care': 'Service client', 'company': 'Entreprise', 'help center': 'Centre d’aide',
    'returns & refunds': 'Retours et remboursements', 'shipping info': 'Informations de livraison',
    'contact us': 'Nous contacter', 'about us': 'À propos', 'become a seller': 'Devenir vendeur',
    'seller dashboard': 'Tableau de bord vendeur', 'privacy policy': 'Politique de confidentialité',
    'terms & conditions': 'Conditions générales',
    'a global marketplace built on trust, smart discovery and great value. discover independent sellers, authentic products and a shopping experience that puts you first.': 'Une place de marché mondiale fondée sur la confiance, la découverte et les bons prix. Découvrez des vendeurs indépendants, des produits authentiques et une expérience pensée pour vous.',
    'get deals in your inbox': 'Recevez nos offres par e-mail', 'you@example.com': 'vous@exemple.com',
    'all systems operational': 'Tous les systèmes sont opérationnels', 'all rights reserved.': 'Tous droits réservés.',
    'filters': 'Filtres', 'clear': 'Effacer', 'category': 'Catégorie', 'all categories': 'Toutes les catégories',
    'price range': 'Fourchette de prix', 'min': 'Min', 'max': 'Max', 'brand': 'Marque', 'all brands': 'Toutes les marques',
    'minimum rating': 'Note minimale', 'availability': 'Disponibilité', 'discounts': 'Réductions',
    'discounted items only': 'Articles en promotion uniquement', 'ships from': 'Expédié depuis',
    'anywhere': 'Tous les pays', 'seller / store': 'Vendeur / boutique', 'store slug or id': 'Identifiant ou adresse de la boutique',
    'reset filters': 'Réinitialiser les filtres', 'search products, brands and categories': 'Rechercher des produits, marques et catégories',
    'search': 'Rechercher', 'categories': 'Catégories', 'no instant matches. press enter to search all products.': 'Aucun résultat immédiat. Appuyez sur Entrée pour rechercher tous les produits.',
    'still have questions? contact us →': 'Encore des questions ? Contactez-nous →',
    'that page could not be found.': 'Cette page est introuvable.', 'last updated': 'Dernière mise à jour',
    'get in touch': 'Contactez-nous', 'our team typically responds within one business day.': 'Notre équipe répond généralement sous un jour ouvrable.',
    'email support': 'Assistance par e-mail', 'seller support': 'Assistance vendeurs', 'head office': 'Siège social',
    'thanks for reaching out. your reference is': 'Merci de nous avoir contactés. Votre référence est',
    'send another message': 'Envoyer un autre message', 'your name': 'Votre nom', 'subject': 'Objet',
    'how can we help?': 'Comment pouvons-nous vous aider ?', 'send message': 'Envoyer le message',
    'this page wandered off': 'Cette page s’est égarée', 'the link may be broken or the page may have moved. let’s get you back to the marketplace.': 'Le lien est peut-être incorrect ou la page a été déplacée. Retournons à la boutique.',
    'back home': 'Retour à l’accueil', 'free shipping on orders over $100': 'Livraison gratuite dès 100 $',
    'flash deals updated daily': 'Offres flash actualisées chaque jour', 'shop smart. trade global.': 'Achetez malin. Commercez dans le monde entier.',
    'order history': 'Historique des commandes', 'track purchases, view invoices and request support.': 'Suivez vos achats, consultez vos factures et demandez de l’aide.',
    'manage your personal information, security and delivery addresses.': 'Gérez vos informations personnelles, la sécurité et vos adresses de livraison.',
    'store live': 'Boutique active', 'verification pending': 'Vérification en attente', 'view storefront': 'Voir la boutique',
    'create, edit and publish your catalogue.': 'Créez, modifiez et publiez votre catalogue.',
    'no products yet': 'Aucun produit pour le moment', 'add your first product to start selling.': 'Ajoutez votre premier produit pour commencer à vendre.',
    'product': 'Produit', 'sku': 'Référence', 'stock': 'Stock', 'status': 'Statut', 'actions': 'Actions',
    'edit product': 'Modifier le produit', 'uploading…': 'Envoi en cours…', 'image uploaded': 'Image envoyée',
    'product created': 'Produit créé', 'product updated': 'Produit modifié', 'product deleted': 'Produit supprimé',
    'available to withdraw': 'Disponible au retrait', 'request payout': 'Demander un versement', 'payout history': 'Historique des versements',
    'no orders': 'Aucune commande', 'orders for your products will appear here.': 'Les commandes de vos produits apparaîtront ici.',
    'net revenue': 'Revenu net', 'after marketplace commission': 'Après commission de la plateforme',
    'orders needing attention': 'Commandes à traiter', 'pending': 'En attente', 'active': 'Actif', 'suspended': 'Suspendu',
    'help': 'Aide', 'privacy': 'Confidentialité', 'terms': 'Conditions', 'api docs': 'Documentation API',
    'prices return to normal when the timer ends.': 'Les prix reviennent à la normale à la fin du compte à rebours.',
    'open a store, list products and get paid.': 'Ouvrez une boutique, publiez vos produits et recevez vos paiements.',
    'products you opened recently.': 'Produits que vous avez consultés récemment.',
    'products from verified sellers.': 'Produits de vendeurs vérifiés.',
    'try different filters or search for something else.': 'Essayez d’autres filtres ou recherchez autre chose.',
    'page not found': 'Page introuvable',
    'the link may be broken or the page may have moved.': 'Le lien est peut-être incorrect ou la page a été déplacée.',
    'manage your details, password and delivery addresses.': 'Gérez vos informations, votre mot de passe et vos adresses de livraison.',
    'track orders and view details.': 'Suivez vos commandes et consultez les détails.',
    'create, edit and publish products.': 'Créez, modifiez et publiez vos produits.',
    'an online marketplace for independent sellers. shop products from around the world with tracked delivery and secure payments.': 'Une place de marché en ligne pour les vendeurs indépendants. Achetez des produits du monde entier avec livraison suivie et paiements sécurisés.',
  },
  rw: {
    'the global marketplace': 'Isoko mpuzamahanga',
    'shop smart.': 'Gura neza.', 'trade global.': 'Cururiza ku isi hose.',
    'explore products': 'Reba ibicuruzwa', 'shop flash deals': 'Reba ibiciro byihariye',
    'buyer protection': 'Uburenganzira bw’umuguzi burarinzwe', 'ships worldwide': 'Kohereza ku isi hose',
    'easy returns': 'Kugarura ibicuruzwa biroroshye', 'shop by category': 'Gura ukurikije ubwoko',
    'find exactly what you need, faster.': 'Shaka ibyo ukeneye vuba.', 'view all': 'Reba byose',
    'flash deals': 'Ibiciro byihariye',
    'limited quantities. prices return to normal when the timer ends.': 'Ibicuruzwa ni bike. Ibiciro bisubira uko byari bisanzwe igihe kirangiye.',
    'see all deals →': 'Reba ibyagabanyijwe byose →', 'featured products': 'Ibicuruzwa byatoranyijwe',
    'handpicked for quality and value.': 'Byatoranyijwe kubera ubwiza n’igiciro cyiza.',
    'sell on monkey market': 'Cururiza kuri Monkey Market',
    'reach shoppers worldwide with your own storefront, analytics and payouts.': 'Geza ibicuruzwa byawe ku baguzi bo ku isi hose ukoresheje iduka ryawe.',
    'start selling free': 'Tangira gucuruza ku buntu', 'best sellers': 'Ibicuruzwa bigurwa cyane',
    'what shoppers are loving right now.': 'Ibyo abaguzi bakunda ubu.', 'new arrivals': 'Ibishya',
    'fresh finds from our sellers.': 'Ibicuruzwa bishya by’abacuruzi bacu.', 'recently viewed': 'Ibyo uheruka kureba',
    'pick up where you left off.': 'Komeza aho wari ugeze.', 'shop all products': 'Reba ibicuruzwa byose',
    'discover great value from verified sellers worldwide.': 'Shaka ibicuruzwa byiza ku bacuruzi bemewe bo ku isi hose.',
    'showing all products': 'Ibicuruzwa byose', 'recommended': 'Ibyatoranyijwe',
    'price: low to high': 'Igiciro: gito ujya ku kinini', 'price: high to low': 'Igiciro: kinini ujya ku gito',
    'newest': 'Ibishya', 'top rated': 'Byahawe amanota menshi', 'best selling': 'Bigurwa cyane',
    'biggest discount': 'Igabanyirizwa rinini', 'no products found': 'Nta bicuruzwa bibonetse',
    'try removing some filters or searching for something else.': 'Kuraho ibyo wahisemo mu gushakisha cyangwa ushake ikindi.',
    'browse all products': 'Reba ibicuruzwa byose', 'search products': 'Shakisha ibicuruzwa',
    'product not found': 'Igicuruzwa nticyabonetse', 'back to shop': 'Subira ku iduka',
    'add to cart': 'Ongeraho mu byo ugiye kugura', 'buy now': 'Gura ubu', 'quantity': 'Umubare',
    'out of stock': 'Byashize', 'in stock': 'Birahari', 'read reviews': 'Soma ibitekerezo',
    'message seller': 'Andikira umucuruzi', 'visit store': 'Sura iduka', 'description': 'Ibisobanuro',
    'specifications': 'Ibiranga igicuruzwa', 'reviews': 'Ibitekerezo', 'shipping': 'Kohereza',
    'sign in': 'Injira', 'sign out': 'Sohoka', 'create account': 'Fungura konti', 'welcome back': 'Urahawe ikaze',
    'email address': 'Imeyili', 'password': 'Ijambo ry’ibanga', 'first name': 'Amazina yawe',
    'last name': 'Izina ry’umuryango', 'country': 'Igihugu', 'currency': 'Ifaranga', 'language': 'Ururimi',
    'choose a language': 'Hitamo ururimi', 'customer': 'Umukiriya', 'seller': 'Umucuruzi',
    'customer account': 'Konti y’umukiriya', 'seller account': 'Konti y’umucuruzi',
    'my profile': 'Umwirondoro wanjye', 'my orders': 'Ibyo natumije', 'messages': 'Ubutumwa',
    'wishlist': 'Ibyo nifuje', 'cart': 'Ibyo ngiye kugura', 'shopping cart': 'Ibyo ngiye kugura',
    'your cart is empty': 'Nta bicuruzwa urashyira mu byo ugiye kugura', 'start shopping': 'Tangira guhaha',
    'continue shopping': 'Komeza guhaha', 'order summary': 'Incamake y’ibyo watumije', 'subtotal': 'Igiteranyo',
    'discount': 'Igabanyirizwa', 'total': 'Byose hamwe', 'proceed to checkout': 'Komeza wishyure',
    'seller accounts cannot place orders.': 'Konti z’abacuruzi ntizemerewe gutumiza ibicuruzwa.',
    'checkout': 'Kwishyura', 'back to cart': 'Subira ku byo ugiye kugura',
    'complete your payment': 'Soza ubwishyu', 'send': 'Ohereza', 'write a message…': 'Andika ubutumwa…',
    'no conversations yet': 'Nta biganiro biraboneka', 'select a conversation': 'Hitamo ikiganiro',
    'view product': 'Reba igicuruzwa', 'no messages yet. say hello!': 'Nta butumwa buraboneka. Tangiza ikiganiro!',
    'open a product and message its seller to start a chat.': 'Fungura igicuruzwa wandikire umucuruzi kugira ngo mutangire ikiganiro.',
    'seller center': 'Aho umucuruzi akorera', 'seller account · seller center': 'Konti y’umucuruzi · Aho akorera',
    'overview': 'Incamake', 'products': 'Ibicuruzwa', 'orders': 'Ibyatumijwe', 'inventory': 'Ibarura ry’ibihari',
    'payouts': 'Amafaranga yishyuwe', 'promotions': 'Kwamamaza', 'customers': 'Abakiriya',
    'transactions': 'Ibyakozwe', 'store settings': 'Igenamiterere ry’iduka', 'new product': 'Igicuruzwa gishya',
    'create product': 'Ongeraho igicuruzwa', 'edit': 'Hindura', 'delete': 'Siba', 'save changes': 'Bika impinduka',
    'cancel': 'Hagarika', 'product name': 'Izina ry’igicuruzwa', 'product image': 'Ifoto y’igicuruzwa',
    'upload image': 'Ohereza ifoto', 'quantity available': 'Umubare uhari',
    'create your account': 'Fungura konti yawe', 'already a member?': 'Usanzwe ufite konti?',
    'forgot password?': 'Wibagiwe ijambo ry’ibanga?', 'open your store': 'Fungura iduka ryawe',
    'create store': 'Fungura iduka', 'notifications': 'Ubutumwa bushya', 'profile': 'Umwirondoro',
    'home': 'Ahabanza', 'shop': 'Iduka', 'all products': 'Ibicuruzwa byose', 'free shipping': 'Kohereza ku buntu',
    'fast, tracked delivery': 'Kohereza vuba kandi bikurikiranwa', 'secure payments': 'Kwishyura mu mutekano',
    'verified marketplace': 'Isoko ryemewe', '24/7 support': 'Ubufasha igihe cyose',
    'customer care': 'Serivisi y’abakiriya', 'company': 'Ikigo', 'help center': 'Aho ufatira ubufasha',
    'returns & refunds': 'Kugarura ibicuruzwa no gusubizwa amafaranga', 'shipping info': 'Amakuru yo kohereza',
    'contact us': 'Twandikire', 'about us': 'Ibyerekeye twe', 'become a seller': 'Ba umucuruzi',
    'seller dashboard': 'Imbonerahamwe y’umucuruzi', 'privacy policy': 'Amabwiriza y’ibanga',
    'terms & conditions': 'Amategeko n’amabwiriza',
    'a global marketplace built on trust, smart discovery and great value. discover independent sellers, authentic products and a shopping experience that puts you first.': 'Isoko mpuzamahanga ryubakiye ku cyizere, gushaka neza n’ibiciro byiza. Menya abacuruzi bigenga, ibicuruzwa nyakuri n’uburyo bwo guhaha bwita kuri wowe.',
    'get deals in your inbox': 'Akira amakuru y’ibiciro byagabanyijwe kuri imeyili', 'you@example.com': 'wowe@example.com',
    'all systems operational': 'Sisitemu zose zirakora', 'all rights reserved.': 'Uburenganzira bwose burabitswe.',
    'filters': 'Shungura', 'clear': 'Siba', 'category': 'Ubwoko', 'all categories': 'Ubwoko bwose',
    'price range': 'Urugero rw’ibiciro', 'min': 'Gito', 'max': 'Kinini', 'brand': 'Ikirango', 'all brands': 'Ibirango byose',
    'minimum rating': 'Amanota make', 'availability': 'Kuboneka', 'discounts': 'Ibiciro byagabanyijwe',
    'discounted items only': 'Ibicuruzwa byagabanyijwe gusa', 'ships from': 'Biva mu gihugu',
    'anywhere': 'Ahantu hose', 'seller / store': 'Umucuruzi / iduka', 'store slug or id': 'Izina cyangwa nimero y’iduka',
    'reset filters': 'Siba ibyo wahisemo', 'search products, brands and categories': 'Shakisha ibicuruzwa, ibirango n’ubwoko',
    'search': 'Shakisha', 'categories': 'Ubwoko', 'no instant matches. press enter to search all products.': 'Nta bihuye bibonetse. Kanda Enter ushakishe ibicuruzwa byose.',
    'still have questions? contact us →': 'Uracyafite ibibazo? Twandikire →', 'that page could not be found.': 'Urwo rupapuro ntirubonetse.',
    'last updated': 'Byavuguruwe', 'get in touch': 'Twandikire', 'our team typically responds within one business day.': 'Itsinda ryacu risubiza mu munsi umwe w’akazi.',
    'email support': 'Ubufasha kuri imeyili', 'seller support': 'Ubufasha bw’abacuruzi', 'head office': 'Icyicaro gikuru',
    'send another message': 'Ohereza ubundi butumwa', 'your name': 'Amazina yawe', 'subject': 'Umutwe w’ubutumwa',
    'how can we help?': 'Twagufasha dute?', 'send message': 'Ohereza ubutumwa',
    'this page wandered off': 'Urupapuro rwarabuze', 'back home': 'Subira ahabanza',
    'order history': 'Amateka y’ibyo watumije', 'track purchases, view invoices and request support.': 'Kurikirana ibyo waguze, reba inyemezabuguzi kandi usabe ubufasha.',
    'manage your personal information, security and delivery addresses.': 'Genzura amakuru yawe, umutekano na aderesi zo koherezaho.',
    'store live': 'Iduka rirakora', 'verification pending': 'Igenzura riracyakorwa', 'view storefront': 'Reba iduka',
    'create, edit and publish your catalogue.': 'Ongeraho, hindura kandi ushyire ahagaragara ibicuruzwa byawe.',
    'no products yet': 'Nta bicuruzwa birashyirwaho', 'add your first product to start selling.': 'Ongeraho igicuruzwa cya mbere utangire gucuruza.',
    'product': 'Igicuruzwa', 'sku': 'Nimero y’igicuruzwa', 'stock': 'Ibihari', 'status': 'Imimerere', 'actions': 'Ibikorwa',
    'image uploaded': 'Ifoto yoherejwe', 'product created': 'Igicuruzwa cyongeweho', 'product updated': 'Igicuruzwa cyahinduwe',
    'product deleted': 'Igicuruzwa cyasibwe', 'available to withdraw': 'Amafaranga ushobora kubikuza',
    'request payout': 'Saba kwishyurwa', 'payout history': 'Amateka y’ubwishyu', 'no orders': 'Nta byatumijwe',
    'orders for your products will appear here.': 'Ibyatumijwe ku bicuruzwa byawe bizagaragara hano.',
    'net revenue': 'Amafaranga asigara', 'after marketplace commission': 'Nyuma ya komisiyo y’isoko',
    'help': 'Ubufasha', 'privacy': 'Ibanga', 'terms': 'Amategeko', 'api docs': 'Inyandiko za API',
    'prices return to normal when the timer ends.': 'Ibiciro bisubira uko byari bisanzwe igihe kirangiye.',
    'open a store, list products and get paid.': 'Fungura iduka, shyira ibicuruzwa ahagaragara kandi wishyurwe.',
    'products you opened recently.': 'Ibicuruzwa waherutse kureba.',
    'products from verified sellers.': 'Ibicuruzwa by’abacuruzi bemewe.',
    'try different filters or search for something else.': 'Gerageza ibindi byo gushungura cyangwa ushake ikindi.',
    'page not found': 'Urupapuro ntirubonetse',
    'the link may be broken or the page may have moved.': 'Umurongo ushobora kuba utari wo cyangwa urupapuro rwimutse.',
    'manage your details, password and delivery addresses.': 'Genzura amakuru yawe, ijambo ry’ibanga na aderesi zo koherezaho.',
    'track orders and view details.': 'Kurikirana ibyatumijwe kandi urebe ibisobanuro.',
    'create, edit and publish products.': 'Ongeraho, hindura kandi ushyire ahagaragara ibicuruzwa byawe.',
    'an online marketplace for independent sellers. shop products from around the world with tracked delivery and secure payments.': 'Isoko ry’umurongo ry’abacuruzi bigenga. Gura ibicuruzwa byo ku isi hose hamwe no kohereza bikurikiranwa no kwishyura mu mutekano.',
  },
};

const textNodes = new WeakMap<Text, { source: string; last: string }>();
const attributes = new WeakMap<Element, Map<string, { source: string; last: string }>>();
let activeLocale: Locale = 'en';
let observer: MutationObserver | null = null;

function phraseFor(source: string) {
  const normalized = source.replace(/\s+/g, ' ').trim().toLocaleLowerCase();
  const french = phrases.fr[normalized];
  const kinyarwanda = phrases.rw[normalized];
  const englishKey = french || kinyarwanda
    ? normalized
    : Object.entries(phrases.fr).find(([, value]) => value.toLocaleLowerCase() === normalized)?.[0]
      ?? Object.entries(phrases.rw).find(([, value]) => value.toLocaleLowerCase() === normalized)?.[0];
  if (!englishKey) return source;
  const translated = activeLocale === 'en'
    ? englishKey
    : phrases[activeLocale][englishKey] ?? source;
  const leading = source.match(/^\s*/)?.[0] ?? '';
  const trailing = source.match(/\s*$/)?.[0] ?? '';
  const text = source.trim();
  const value = text && text[0] === text[0].toLocaleUpperCase()
    ? translated[0].toLocaleUpperCase() + translated.slice(1)
    : translated;
  return `${leading}${value}${trailing}`;
}

function translateText(node: Text) {
  const current = node.nodeValue ?? '';
  const existing = textNodes.get(node);
  const source = existing && current === existing.last ? existing.source : current;
  const translated = phraseFor(source);
  textNodes.set(node, { source, last: translated });
  if (translated !== current) node.nodeValue = translated;
}

function translateAttributes(element: Element) {
  if (element.closest('[translate="no"]')) return;
  let saved = attributes.get(element);
  if (!saved) {
    saved = new Map();
    attributes.set(element, saved);
  }
  for (const name of ['aria-label', 'placeholder', 'title', 'alt']) {
    const current = element.getAttribute(name);
    if (current === null) continue;
    const existing = saved.get(name);
    const source = existing && current === existing.last ? existing.source : current;
    const translated = phraseFor(source);
    saved.set(name, { source, last: translated });
    if (translated !== current) element.setAttribute(name, translated);
  }
}

function visit(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const parent = root.parentElement;
    if (parent && !parent.closest('[translate="no"]') && !['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(parent.tagName)) translateText(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root !== document.body) return;
  const element = root as Element;
  translateAttributes(element);
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (parent && !parent.closest('[translate="no"]') && !['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(parent.tagName)) translateText(node as Text);
  }
}

/** Translates interface phrases as React renders them, including later query results and dialogs. */
export function setPageLanguage(locale: string) {
  activeLocale = locale === 'fr' || locale === 'rw' ? locale : 'en';
  if (!document.body) return;
  visit(document.body);
  if (!observer) {
    observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'characterData') visit(record.target);
        for (const node of record.addedNodes) visit(node);
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  }
}
