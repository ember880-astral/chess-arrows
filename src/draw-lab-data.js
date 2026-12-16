export const DRAW_PUZZLES = [
  {
    id: "corner-net-a",
    title: "The corner net",
    theme: "Stalemate pattern · 1 of 3",
    fen: "7b/8/8/8/8/8/2k5/Kn6 b - - 0 1",
    answer: "b1c3",
    prompt: "Black to move. Find the quiet knight move that leaves White with no legal move — without giving check.",
    explanation: "Nc3 seals a1, a2, b1 and b2. White is not in check, but every king square is covered: stalemate.",
  },
  {
    id: "corner-net-b",
    title: "Mirror the net",
    theme: "Stalemate pattern · 2 of 3",
    fen: "8/b7/8/8/8/8/5k2/6nK b - - 0 1",
    answer: "g1f3",
    prompt: "Black to move. Set the same trap from the opposite side of the board.",
    explanation: "Nf3 takes away h2 while the king covers g1 and g2. White has no move and is not in check — a draw.",
  },
  {
    id: "corner-net-c",
    title: "One last save",
    theme: "Stalemate pattern · 3 of 3",
    fen: "Kn6/2k5/8/8/8/8/7b/8 b - - 0 1",
    answer: "b8c6",
    prompt: "Black to move. Can you force stalemate in the top-left corner?",
    explanation: "Nc6 covers a7 and b8, and the king covers b7. White is stalemated — the half-point is safe.",
  },
];
