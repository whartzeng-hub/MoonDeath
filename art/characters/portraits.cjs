const {path,line,wash,dot,group,place,pair,star,flower,crescent,frond,spray,halo} = require('./ink.cjs')
const {face,bangs,blueHood,redHood,matchGirl,seaQueen,aliceBow} = require('./faces.cjs')

function cloak(paint,border) {
  return path('M77 790 Q80 558 187 481 Q311 424 411 491 Q507 527 539 800Z',paint)+
    path('M204 510 Q273 582 295 555 L350 533 L417 800 L195 800Z','milk')+
    pair(path('M186 462 Q264 482 300 553 Q217 757 250 801 L26 801 Q63 549 186 462Z',paint)+
    line('M169 509 Q103 562 104 717 L67 789 M149 700 L161 632 Q192 596 200 570 M253 604 Q196 743 216 792','25213b',3.7,.72)+
    line('M276 592 Q225 746 237 797 M282 595 Q234 757 245 797',border,2.4)+
    path('M126 445 Q189 384 267 476 L300 544 Q180 555 115 601 Q79 527 126 445Z',paint)+
    line('M112 574 Q190 501 289 523 M128 466 Q163 420 238 478',border,3.6)+
    line('M128 518 Q196 483 241 492 M138 496 Q182 477 199 480','2e263c',2.6))+
    pair(line('M274 586 L302 621 L274 649 L302 676 L274 710 L302 749 L274 783','785a53',2))+
    dot(300,546,57,'night',57,1,'f1c875',4)
}

function traveller() {
  return spray('garden')+halo()+group('rotate(5 300 350)',blueHood())+
    cloak('lapis','ace8e7')+crescent(302,547,.97,16)+
    frond(40,806,1.4,1,'milk')+frond(568,795,1.4,-32,'lapis')+
    flower(101,721,1.23,15)+flower(474,743,.95,7)+flower(510,680,.56,-35)
}

function red() {
  return spray('thorn','d05257')+halo(216,'ffbd77')+
    group('rotate(-6 300 350)',redHood())+
    cloak('cherry','fda276')+flower(300,547,1.62,17,'cherry')+
    pair(frond(96,789,1.15,-8)+frond(106,789,.88,32)+
    dot(86,748,19,'cherry')+dot(132,706,13,'cherry')+flower(120,780,.8,-10))
}

function girl() {
  return spray('evening','ffdbad')+halo(200,'fde4c2')+
    group('rotate(-9 300 320)',matchGirl())+
    path('M36 800 Q45 492 206 480 L405 460 Q579 536 546 800Z','wood')+
    path('M182 530 Q298 616 429 547 Q539 701 403 794 L371 614 L170 562Z','cherry')+
    path('M114 439 Q131 396 192 431 Q311 514 432 407 Q496 381 498 454 Q514 514 457 556 Q300 647 133 546 Q82 494 114 439Z','cherry')+
    line('M135 478 Q267 566 445 470 M110 495 Q271 591 477 471 M138 527 Q307 608 443 524 M376 590 L397 711 M400 591 Q442 675 427 721','fdbb8a',4)+
    line('M145 445 Q183 500 294 505 M328 549 Q469 495 486 431 M411 570 Q458 635 457 700','833248',5)+
    group('rotate(-7 304 680)',
      path('M193 584 L363 584 L419 631 L413 771 L189 765Z','gold')+
      path('M193 585 L373 592 L369 747 L196 758Z','wood')+
      line('M209 602 L360 604 L354 735 L210 742Z M219 727 L222 617 L347 619 L340 723Z','ffdaa0',3)+star(277,674,2.7)+
      path('M98 782 Q104 685 196 635 Q233 617 230 649 Q228 687 253 714 Q277 761 223 788Z M474 777 Q451 662 396 648 Q377 641 380 659 Q394 694 351 706 Q330 720 339 746 Q360 779 392 791Z','blush')+
      line('M226 659 Q185 661 177 674 M226 677 Q193 683 190 696 M235 696 Q202 709 201 722 M384 690 Q416 689 429 720 M373 704 Q400 715 407 727 M364 720 Q400 745 400 747','a14c4b',2.4))+
    pair(path('M36 800 Q50 745 126 701 L225 800Z','wood')+line('M90 721 L196 791 M79 729 L171 790','eacf99',3))
}

function alice() {
  return spray('door')+halo(206,'fef0c0')+
    pair(path('M207 235 Q75 335 90 447 Q106 590 45 655 C146 574 114 490 164 485 C187 531 82 586 176 700 C118 578 266 560 242 397Z','straw')+
      line('M190 295 Q99 324 111 464 Q131 554 83 589 M131 476 Q162 424 144 382 M208 424 Q226 482 175 517 M173 549 Q137 604 154 653','fff4d3',4))+
    group('rotate(4 300 330)',aliceBow())+
    path('M61 665 Q43 530 160 467 L272 489 L360 467 Q544 441 555 639 L493 704 L471 800 L116 800 L108 702Z','lapis')+
    path('M143 470 Q300 619 464 460 L415 670 L459 800 L151 800 L182 660Z','milk')+
    pair(path('M252 442 Q221 461 162 466 Q152 566 288 562 L303 503Z','milk')+
      line('M167 484 Q160 537 263 547 M136 488 Q144 598 217 655 M109 560 Q76 646 110 681 M132 598 Q144 648 157 669','415074',3)+
      path('M294 515 Q267 490 216 500 Q204 532 229 585 L282 543 L215 670 L282 647 L296 701 L303 535Z','night')+
      line('M221 516 L281 524 L239 553 M276 590 L236 653','8da5b7',3))+
    dot(300,531,30,'gold')+crescent(300,532,.53)+
    line('M300 552 Q274 617 385 689','a76d42',3.5)+
    dot(390,719,71,'gold',71,1,'563631',3)+dot(391,717,58,'milk')+
    line('M391 683 L391 715 L435 724 M390 663 L390 674 M391 768 L391 756 M348 715 L338 715 M432 715 L442 715','3b2d3e',4)+dot(391,717,5,'gold')
}

function mermaid() {
  return spray('crest')+halo(195,'a2efea')+
    pair(path('M236 96 C45 141 130 357 36 470 C6 506 69 671 141 609 Q80 611 97 533 C207 650 97 726 65 715 Q215 742 214 618 Q281 675 218 708 Q355 729 307 372Z','lake')+
      line('M170 181 C105 296 150 381 69 452 Q1 548 113 599 M141 342 C102 498 208 490 173 631 Q165 683 121 698 M150 356 Q134 428 194 491 M219 437 Q195 582 247 621','83dfdc',4))+
    group('rotate(-6 300 320)',seaQueen())+
    path('M62 800 Q81 651 129 539 Q164 475 250 467 Q290 527 353 467 Q440 466 479 573 L540 800Z','lake')+
    pair(path('M231 451 Q203 462 173 487 L91 455 L144 551 L82 521 Q100 574 251 644 L301 609Z','frost')+
      line('M107 473 L250 594 L158 556 L241 609 M169 503 L259 561 M194 472 L282 578','346e87',3)+
      line('M136 580 Q181 700 295 711 M138 610 Q177 755 292 752 M211 477 Q219 564 298 581','f6cf86',3.2)+
      flower(152,601,.85,-18,'gold')+dot(186,653,9,'milk')+dot(214,678,7,'milk'))+
    path('M300 540 Q384 621 300 687 Q217 630 300 540','gold')+
    path('M300 563 Q362 622 300 665 Q238 625 300 563','lake')+star(303,600,1.5)
}

module.exports={traveller,girl,red,alice,mermaid}

const {wolfMask,hunterMask,slitMask,maskFrame,crown} = require('./masks.cjs')

function piglet(pigment,mood) {
  const eyes = mood==='shut' ? line('M144 302 Q200 331 241 299','41253a',7) :
    dot(201,295,21,'coal',27)+dot(208,284,8,'fff9e7')+line(mood==='sad'?'M147 261 Q231 251 234 219':'M153 229 L237 256','642d38',6)
  return path('M29 771 Q75 482 197 393 L420 391 Q573 496 579 786Z',pigment)+
    pair(path('M245 152 Q193 47 39 45 Q10 66 102 243Z','blush')+
      path('M174 156 Q149 109 61 83 Q80 165 118 187Z','cherry'))+
    path('M122 248 Q150 85 310 92 Q458 95 484 244 Q596 437 344 493 Q125 520 83 367 Q69 313 122 248Z','blush')+
    pair(eyes+dot(143,348,48,'rouge',26,.5))+
    dot(300,363,105,'blush',66,1,'4d2b3b',5)+
    pair(dot(259,357,15,'bark',27))+
    path('M296 132 Q209 84 225 41 Q261 84 351 58 L320 84 L369 79 Q381 137 296 132','straw')+
    path('M116 403 Q300 527 482 406 L478 525 Q323 640 128 530Z',pigment)+
    line('M138 448 Q306 564 473 445 M136 502 Q306 601 464 479','ffeac4',6)+
    flower(309,555,1.45,2,'gold')+line('M254 639 L368 611 M264 695 L364 659','fae594',7)
}
function pigs() {
  return spray('hut') + halo(246) + place(32,93,.5,9,piglet('lapis','sad'))+
    place(252,152,.55,-9,piglet('wood','shut'))+place(107,334,.67,0,piglet('cherry','stern'))
}

function jingwei() {
  return spray('brook')+halo(213)+
    path('M280 778 Q241 662 111 425 Q129 215 216 164 Q385 102 443 232 Q492 311 432 424 Q494 527 584 799Z','milk')+
    path('M258 167 Q270 85 417 33 L372 121 Q487 29 528 59 Q438 162 388 205 L533 136 Q475 228 428 251Z','cherry')+
    line('M309 183 L389 84 M364 192 L465 103 M416 212 L503 160','ffc77b',4)+
    path('M151 230 Q280 79 431 205 Q477 290 449 384 L370 324 L357 389 L248 314 L127 363Z','cherry')+
    path('M104 309 Q168 253 326 232 L281 268 L364 251 L244 335 L167 398 L164 360 L95 395Z','night')+
    dot(216,288,47,'gold')+dot(220,287,33,'coal')+dot(207,266,12,'fff8dc')+dot(233,298,6,'ffc97d')+
    path('M141 296 Q21 297 41 443 Q68 392 159 359Z','gold')+line('M42 404 Q77 340 155 341','9e603f',4)+
    path('M427 385 Q544 458 579 701 L560 647 L533 786 L453 735 L435 800 L333 780 Q303 535 427 385Z','lake')+
    path('M414 420 Q273 442 354 687 L380 640 L402 716 L430 674 L490 736 L488 629 L544 671 Q540 487 414 420Z','lapis')+
    line('M400 478 Q425 584 456 618 M425 472 Q461 563 504 593 M364 526 L397 618 M188 403 L239 455 L231 429 L295 496 M251 518 L271 566 L292 517','c6eff1',4)+
    line('M167 486 Q260 642 439 367','d39b57',7)+flower(265,548,1.44,4,'gold')
}

function greed() {
  return spray('hunger','ec7970') + halo(218,'d48b83')+
    path('M34 800 Q23 385 286 319 Q565 292 566 800Z','wine')+
    slitMask()+pair(frond(73,815,.93,-12,'wine')+
      line('M119 504 Q160 695 305 724 M150 485 Q209 679 302 655','e9b770',5)+
      dot(192,676,16,'gold')+dot(118,713,29,'gold')+dot(198,705,8,'milk')+
      path('M73 778 Q177 721 179 639 Q184 614 208 617 L230 587 Q251 558 265 579 L261 639 L288 585 Q306 567 309 601 Q301 734 242 770 L229 806Z','blush')+
      line('M191 711 L224 604 M237 710 L267 618','7d344c',3.2))+
    dot(300,608,104,'bloom',103,.34)+path('M233 571 L273 522 L331 516 L371 550 L344 612 L294 631 L236 618Z','gold')+
    line('M246 560 L299 562 L334 519 M299 562 L329 603 L364 553 M298 562 L272 623','fff3ab',3)+star(301,565,2.4)
}

function wolf() {
  return spray('snarl','f69c67')+halo(200,'f2cc8e')+
    path('M5 800 L80 498 L108 548 L211 338 L407 356 L510 466 L503 524 L578 511 L580 800Z','night')+
    pair(path('M141 396 L59 474 L98 473 L49 550 L137 528 L119 591 L301 695 L310 471Z','plum')+
      line('M70 743 L111 627 L123 684 L156 631 L194 666 M134 453 L121 501 L189 463','8092ae',3))+
    path('M120 405 Q241 572 500 416 L544 509 Q346 653 58 514Z','cherry')+
    line('M84 484 Q323 587 529 477','ffbd78',6)+
    group('rotate(-7 300 290)',wolfMask())+
    pair(line('M72 513 L158 604 L179 597 L214 649 L302 663','cb955c',9))+
    crescent(300,661,1.65,50)
}

function hunter() {
  return spray('clearing','f5ac7f')+halo(204,'ffd28b')+
    path('M54 800 Q31 504 157 430 L439 430 Q550 469 583 800Z','jade')+
    path('M79 482 Q136 415 193 435 L365 506 L470 421 L547 551 Q414 613 284 579 Q202 633 79 482Z','cherry')+
    group('rotate(-5 300 327)',hunterMask())+
    pair(path('M149 531 L112 628 L218 605 L166 657 L296 791 L300 594Z','jade')+
      line('M142 642 L205 674 L280 776 M306 628 Q215 658 132 563','9fa37f',3.5))+
    path('M430 549 L95 779 L222 811 L494 587Z','bark')+
    line('M432 564 L114 784 M468 589 L196 796','e5be82',3)+
    frond(75,801,1.4,-11)+flower(101,738,1.13,48,'cherry')
}

function faceless() {
  return spray('doppel')+halo(218)+
    pair(path('M96 800 L70 576 L38 626 L94 379 L182 415 L306 500 L306 800Z','lapis')+
      path('M281 527 L182 432 L164 549 L107 486 L128 622 L300 798Z','frost')+
      line('M84 650 L271 787 M169 505 L246 676 M172 564 L268 660','babfea',4))+
    maskFrame()+star(311,610,3.7)
}

function kane() {
  return spray('heart','c27070') + halo(225,'d58b61')+
    path('M38 800 L88 483 Q310 124 505 446 L571 800Z','coal')+
    pair(path('M301 560 L169 378 L27 290 L70 497 L156 506 L49 563 L293 741Z','night','d8b26e',4)+
      path('M277 566 L138 378 L93 421 L71 349 L66 483 L137 452 L252 611Z','gold')+
      line('M122 594 Q223 726 309 646 M83 617 L271 769','dcaa6c',5))+
    crown()+path('M300 490 L360 615 L300 757 L242 618Z','gold')+
    path('M300 541 L342 605 L300 696 L263 605Z','cherry')+star(301,604,2.3)
}

// The girl imagines a grandmother broad enough to shelter the entire street.
function guardian() {
  return spray('winter shawl','ffbc91')+halo(233,'f7d698',326)+
    path('M12 800 Q0 486 134 388 Q290 311 467 403 Q586 489 594 800Z','lapis')+
    pair(path('M147 351 Q87 407 41 590 L154 564 L82 646 L148 620 L100 800 L300 800 L301 497Z','plum')+
      path('M121 436 Q131 526 299 570 L226 686 L138 586 L40 630Z','lapis')+
      line('M98 538 Q165 596 230 638 L258 595 M118 555 L225 649 L256 613 M99 559 L72 603 L126 570 M288 619 L203 791','fde6b6',3.6)+
      line('M32 775 Q66 676 87 668 L74 774 M164 643 L184 745 L276 649','97cde0',4))+
    group('rotate(4 300 314)',
      dot(302,124,97,'milk',105,1,'51445e',3)+
      line('M218 132 Q228 32 316 37 M238 113 Q242 25 349 56 M293 36 Q361 44 367 134','81859e',3)+
      path('M143 400 C11 384 27 135 204 127 Q290 38 438 140 Q583 167 533 351 L479 454 L397 359 L248 508Z','milk')+
      path('M112 266 Q122 174 283 173 Q460 144 483 286 Q501 461 300 547 Q98 478 112 266Z','coal')+
      pair(path('M124 436 C28 408 106 294 84 253 Q77 186 139 188 C151 120 207 144 226 117 Q297 100 300 181 Q288 239 225 216 Q196 272 142 253 C165 280 163 320 115 325 Q91 398 124 436Z','milk')+
        line('M121 307 Q77 281 114 236 M131 228 Q109 184 184 186 M162 205 Q201 233 242 184 M203 164 Q216 122 260 155 M281 170 Q262 195 237 189','779ab1',3.8)+
        line('M106 289 Q126 302 146 293 M166 167 Q185 150 210 160 M234 140 Q272 135 278 159','fffde1',5)+
        dot(206,367,69,'bloom')+dot(208,375,51,'none',45,1,'ecc581',5)+
        dot(214,366,13,'fffac1',23)+
        path('M141 298 L273 328 Q246 284 141 298Z','milk')+
        line('M112 344 L156 355 M177 428 L200 433 M177 439 L193 445','cdb183',3))+
      line('M259 366 Q300 328 341 366','ebcd85',5))+
    dot(300,570,56,'night',56,1,'f8d391',4)+crescent(300,570,.97,22)+
    pair(frond(137,820,1.26,-27,'milk')+flower(130,755,1.11,-12,'gold')+
      flower(71,701,.73,30,'milk')+flower(223,795,.93,34,'lapis'))
}

function winter() {
  return spray('hoarfrost','a5e7f9')+halo(223,'ceeaf7',360)+
    path('M36 800 L92 482 L308 251 L531 472 L592 800Z','lapis')+
    pair(path('M297 678 L166 492 L45 352 L102 580 L49 555 L112 723 L183 800 L301 787Z','frost')+
      path('M301 678 L123 590 L197 712 L87 693 L176 800 L303 800Z','night')+
      line('M85 436 L181 622 L138 510 L231 621 M96 529 L141 601 M128 729 L227 754 L186 661 L286 735','e0fffb',4))+
    group('rotate(-5 300 336)',
      path('M124 249 L283 111 L482 248 L463 397 L300 615 L146 409Z','night')+
      pair(path('M300 215 L201 86 L197 170 L65 92 L99 219 L40 182 L111 324 L163 468 L166 317 L204 405 L224 297 L294 338Z','frost')+
        path('M189 234 L149 77 L267 195 L301 73 L308 280Z','lapis')+
        line('M76 114 L143 266 L154 367 M62 216 L101 254 M123 233 L190 262 L199 343 M179 133 L210 214 L260 234','e7ffff',4)+
        line('M203 285 L255 304 L213 266 M122 183 L172 239 L162 202','5c799d',3)+
        dot(243,396,65,'aura')+dot(247,391,8,'e8ffff',31)+
        path('M201 337 L278 365 L271 343Z','frost')+
        line('M216 447 L250 490 L232 443 M202 416 L214 425','8fcee1',3.5))+
      path('M300 28 L354 203 L302 332 L241 195Z','frost')+
      path('M300 63 L326 198 L298 253 L271 201Z','lapis')+star(300,189,2.7,'f0fffd'))+
    path('M300 570 L369 680 L300 835 L227 675Z','lapis')+
    path('M300 593 L340 682 L300 753 L257 680Z','frost')+star(300,672,3.7,'f4ffff')+
    pair(frond(95,786,.9,-36,'frost')+star(114,621,1.5))
}
Object.assign(module.exports,{pigs,jingwei,greed,wolf,hunter,faceless,kane,guardian,winter})
