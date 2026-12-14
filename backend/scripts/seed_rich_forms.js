const prisma = require('../src/config/db');

async function seedRichForms() {
  console.log('Seeding rich form configurations into PostgreSQL...');

  const categories = await prisma.category.findMany({
    where: { isDeleted: false }
  });

  const catMap = {};
  categories.forEach(c => {
    catMap[c.slug] = c.id;
  });

  // Category specific dynamic forms
  const CATEGORY_FORM_CONFIGS = {
    'visiting-card': [
      {
        fieldName: 'card_type',
        label: 'Card Type',
        fieldType: 'SELECT',
        options: ['Standard Business Card', 'Luxury Premium Card', 'Metallic Foil Accent Card', 'Transparent PVC Card', 'Textured Letterpress Card', 'Folded Business Card'],
        isRequired: true,
        helpText: 'Select preferred card structure and style',
        sortOrder: 1
      },
      {
        fieldName: 'card_size',
        label: 'Card Size',
        fieldType: 'SELECT',
        options: ['Standard (3.5 x 2.0 inches)', 'Square (2.5 x 2.5 inches)', 'Slim (3.5 x 1.5 inches)', 'European (85 x 55 mm)', 'Custom Dimensions'],
        isRequired: true,
        sortOrder: 2
      },
      {
        fieldName: 'paper_quality',
        label: 'Paper Quality',
        fieldType: 'SELECT',
        options: ['350 GSM Art Card', '400 GSM Heavy Card', '450 GSM Velvet Soft Touch', '300 GSM Textured Cotton', 'Eco Recycled Kraft (350 GSM)'],
        isRequired: true,
        sortOrder: 3
      },
      {
        fieldName: 'printing_side',
        label: 'Printing Side',
        fieldType: 'RADIO',
        options: ['Single Side (Front only)', 'Double Side (Front & Back)'],
        isRequired: true,
        sortOrder: 4
      },
      {
        fieldName: 'quantity',
        label: 'Quantity',
        fieldType: 'SELECT',
        options: ['100 Cards', '250 Cards', '500 Cards', '1,000 Cards', '2,500 Cards', '5,000+ Cards'],
        isRequired: true,
        sortOrder: 5
      },
      {
        fieldName: 'finishing',
        label: 'Finishing',
        fieldType: 'MULTI_SELECT',
        options: ['Matte Lamination', 'Gloss Lamination', 'Velvet Touch', 'Spot UV Varnish', 'Gold Foil Stamping', 'Silver Foil Stamping', 'Embossing', 'Rounded Corners'],
        isRequired: false,
        sortOrder: 6
      },
      {
        fieldName: 'delivery_date',
        label: 'Target Delivery Date',
        fieldType: 'DATE',
        isRequired: false,
        helpText: 'Required by date for your business launch or event',
        sortOrder: 7
      }
    ],

    'wedding-card': [
      {
        fieldName: 'card_style',
        label: 'Card Style',
        fieldType: 'SELECT',
        options: ['Royal Box Invitation', 'Scroll Style (Farman)', 'Traditional Folded Card', 'Modern Minimalist Acrylic Card', 'Pocket Fold Invitation', 'Laser Cut Filigree'],
        isRequired: true,
        sortOrder: 1
      },
      {
        fieldName: 'languages',
        label: 'Language',
        fieldType: 'MULTI_SELECT',
        options: ['English', 'Hindi', 'Gujarati', 'Marathi', 'Sanskrit Shlokas', 'Bilingual (Two Languages)'],
        isRequired: true,
        sortOrder: 2
      },
      {
        fieldName: 'quantity',
        label: 'Quantity',
        fieldType: 'SELECT',
        options: ['150 Sets', '250 Sets', '500 Sets', '750 Sets', '1000 Sets', '1500+ Sets'],
        isRequired: true,
        sortOrder: 3
      },
      {
        fieldName: 'inserts_count',
        label: 'Inserts',
        fieldType: 'SELECT',
        options: ['1 Insert (Single Event)', '2 Inserts (Engagement + Wedding)', '3 Inserts (Mehendi, Sangeet, Reception)', '4+ Custom Event Inserts', 'Envelope Monogram Card Only'],
        isRequired: true,
        sortOrder: 4
      },
      {
        fieldName: 'paper_type',
        label: 'Paper Type',
        fieldType: 'SELECT',
        options: ['Imported Metallic Paper', 'Handmade Deckle Edge Paper', 'Velvet Hardboard', 'Frosted Translucent Sheet', 'Golden Pearlized Paper'],
        isRequired: true,
        sortOrder: 5
      },
      {
        fieldName: 'finishing',
        label: 'Finishing',
        fieldType: 'MULTI_SELECT',
        options: ['Gold Foil Shloka Lettering', 'Wax Seal Stamp & Thread', 'Tassel & Ribbon Tie', 'Laser Cut Border', 'Embossed Monogram', 'Sweet Box Integration'],
        isRequired: false,
        sortOrder: 6
      },
      {
        fieldName: 'event_date',
        label: 'Wedding Ceremony Date',
        fieldType: 'DATE',
        isRequired: true,
        helpText: 'Helps us schedule design proofing and dispatch ahead of your auspicious date',
        sortOrder: 7
      }
    ],

    'banner-hoarding': [
      {
        fieldName: 'banner_width',
        label: 'Width (Feet)',
        fieldType: 'NUMBER',
        placeholder: 'e.g. 10',
        minVal: 1,
        maxVal: 100,
        isRequired: true,
        sortOrder: 1
      },
      {
        fieldName: 'banner_height',
        label: 'Height (Feet)',
        fieldType: 'NUMBER',
        placeholder: 'e.g. 4',
        minVal: 1,
        maxVal: 50,
        isRequired: true,
        sortOrder: 2
      },
      {
        fieldName: 'material',
        label: 'Material',
        fieldType: 'SELECT',
        options: ['Standard Flex (240 GSM)', 'Star Flex Heavy Duty (320 GSM)', 'Backlit Vinyl (for glow signboards)', 'Cotton Canvas Fabric', 'Blackout Vinyl Banner (Double Side)'],
        isRequired: true,
        sortOrder: 3
      },
      {
        fieldName: 'quantity',
        label: 'Quantity',
        fieldType: 'NUMBER',
        placeholder: 'Number of banners',
        minVal: 1,
        defaultValue: '1',
        isRequired: true,
        sortOrder: 4
      },
      {
        fieldName: 'finishing',
        label: 'Finishing',
        fieldType: 'MULTI_SELECT',
        options: ['Eyelets / Metal Rings every 2ft', 'Pole Pockets (Top & Bottom)', 'Reinforced Hemmed Edges', 'Wooden Stick Framing', 'Rope Tie Attachment'],
        isRequired: false,
        sortOrder: 5
      }
    ],

    'box-packaging': [
      {
        fieldName: 'box_style',
        label: 'Box Style',
        fieldType: 'SELECT',
        options: ['Rigid Luxury Box (Magnetic Closure)', 'Corrugated Shipping Box (E-commerce)', 'Tuck End Folding Carton', 'Drawer / Matchbox Style', 'Window Die-Cut Box', 'Cylinder Paper Tube'],
        isRequired: true,
        sortOrder: 1
      },
      {
        fieldName: 'dimensions',
        label: 'Box Dimensions (L x W x H in inches)',
        fieldType: 'TEXT',
        placeholder: 'e.g. 10 x 8 x 4 inches',
        isRequired: true,
        helpText: 'Specify exact internal or external package measurements',
        sortOrder: 2
      },
      {
        fieldName: 'board_gsm',
        label: 'Board Material & Thickness',
        fieldType: 'SELECT',
        options: ['Duplex Board (350 GSM)', 'Kappa Board (1.5mm Luxury Rigid)', 'Kappa Board (2.5mm Ultra Rigid)', 'Kraft Corrugated 3-Ply (E-Flute)', 'Kraft Corrugated 5-Ply Heavy Duty'],
        isRequired: true,
        sortOrder: 3
      },
      {
        fieldName: 'quantity',
        label: 'Quantity',
        fieldType: 'SELECT',
        options: ['250 Boxes', '500 Boxes', '1,000 Boxes', '2,500 Boxes', '5,000 Boxes', '10,000+ Units'],
        isRequired: true,
        sortOrder: 4
      },
      {
        fieldName: 'finishing',
        label: 'Finishing & Inserts',
        fieldType: 'MULTI_SELECT',
        options: ['Matte Soft-Touch Finish', 'Gloss Thermal Lamination', 'Metallic Foil Stamped Logo', 'Custom EVA Foam Insert', 'Satin Fabric Lining', 'Clear PVC Window'],
        isRequired: false,
        sortOrder: 5
      }
    ],

    'brochure': [
      {
        fieldName: 'fold_style',
        label: 'Fold Style',
        fieldType: 'SELECT',
        options: ['Bi-Fold (4 Panels)', 'Tri-Fold (6 Panels - Letter Fold)', 'Z-Fold (6 Panels - Accordion)', 'Gate Fold (8 Panels)', 'Multi-Page Booklet / Catalog'],
        isRequired: true,
        sortOrder: 1
      },
      {
        fieldName: 'paper_weight',
        label: 'Paper GSM',
        fieldType: 'SELECT',
        options: ['130 GSM Gloss Art Paper', '170 GSM Premium Matt Paper', '250 GSM Sturdy Cover Board', '300 GSM Heavy Cardstock'],
        isRequired: true,
        sortOrder: 2
      },
      {
        fieldName: 'open_size',
        label: 'Open Flat Size',
        fieldType: 'SELECT',
        options: ['A4 (8.27 x 11.69 inches)', 'A3 (11.69 x 16.53 inches)', 'Custom Square (8 x 8 inches)'],
        isRequired: true,
        sortOrder: 3
      },
      {
        fieldName: 'quantity',
        label: 'Quantity',
        fieldType: 'SELECT',
        options: ['250 Copies', '500 Copies', '1,000 Copies', '2,500 Copies', '5,000 Copies'],
        isRequired: true,
        sortOrder: 4
      },
      {
        fieldName: 'finishing',
        label: 'Finishing',
        fieldType: 'MULTI_SELECT',
        options: ['Spot UV on Logo/Cover', 'Gold Foil Accents', 'Matte Thermal Lamination', 'Die-Cut Shape Edge'],
        sortOrder: 5
      }
    ],

    'standee': [
      {
        fieldName: 'standee_type',
        label: 'Standee Type',
        fieldType: 'SELECT',
        options: ['Roll-Up Aluminium Pull-Up Standee', 'Luxury Broad Base Roll-Up Standee', 'X-Banner Standee', 'Life-Size Cutout Standee with easel backing'],
        isRequired: true,
        sortOrder: 1
      },
      {
        fieldName: 'standee_size',
        label: 'Dimensions',
        fieldType: 'SELECT',
        options: ['Standard: 2 x 5 Feet (24 x 60 inches)', 'Popular: 2.5 x 6 Feet (30 x 72 inches)', 'Large: 3 x 6 Feet (36 x 72 inches)', 'Wide: 4 x 6 Feet (48 x 72 inches)'],
        isRequired: true,
        sortOrder: 2
      },
      {
        fieldName: 'media_material',
        label: 'Media Material',
        fieldType: 'SELECT',
        options: ['Star Flex (Non-Curl Treated)', 'Grey-Back PET Film (Ultra Smooth)', 'Cloth Fabric Canvas (No Glare)'],
        isRequired: true,
        sortOrder: 3
      },
      {
        fieldName: 'quantity',
        label: 'Quantity',
        fieldType: 'NUMBER',
        defaultValue: '1',
        minVal: 1,
        isRequired: true,
        sortOrder: 4
      },
      {
        fieldName: 'carry_bag',
        label: 'Padded Oxford Carry Bag Included?',
        fieldType: 'CHECKBOX',
        defaultValue: 'true',
        sortOrder: 5
      }
    ]
  };

  for (const [slug, fields] of Object.entries(CATEGORY_FORM_CONFIGS)) {
    const catId = catMap[slug];
    if (!catId) continue;

    console.log(`Configuring form fields for category: ${slug}...`);

    for (const f of fields) {
      await prisma.categoryFormField.upsert({
        where: {
          categoryId_fieldName: {
            categoryId: catId,
            fieldName: f.fieldName
          }
        },
        update: {
          label: f.label,
          fieldType: f.fieldType,
          options: f.options || null,
          isRequired: Boolean(f.isRequired),
          placeholder: f.placeholder || null,
          defaultValue: f.defaultValue || null,
          helpText: f.helpText || null,
          minVal: f.minVal !== undefined ? f.minVal : null,
          maxVal: f.maxVal !== undefined ? f.maxVal : null,
          sortOrder: f.sortOrder,
          isActive: true,
          isDeleted: false
        },
        create: {
          categoryId: catId,
          fieldName: f.fieldName,
          label: f.label,
          fieldType: f.fieldType,
          options: f.options || null,
          isRequired: Boolean(f.isRequired),
          placeholder: f.placeholder || null,
          defaultValue: f.defaultValue || null,
          helpText: f.helpText || null,
          minVal: f.minVal !== undefined ? f.minVal : null,
          maxVal: f.maxVal !== undefined ? f.maxVal : null,
          sortOrder: f.sortOrder,
          isActive: true,
          isDeleted: false
        }
      });
    }
  }

  const total = await prisma.categoryFormField.count({ where: { isDeleted: false } });
  console.log(`Seeding complete. Total active form fields in DB: ${total}`);
  await prisma.$disconnect();
}

seedRichForms().catch(err => {
  console.error(err);
  process.exit(1);
});
