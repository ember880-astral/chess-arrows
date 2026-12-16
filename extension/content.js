(() => {
  // node_modules/chess.js/dist/esm/chess.js
  function rootNode(comment) {
    return comment !== null ? { comment, variations: [] } : { variations: [] };
  }
  function node(move, suffix, nag, comment, variations) {
    const node2 = { move, variations };
    if (suffix) {
      node2.suffix = suffix;
    }
    if (nag) {
      node2.nag = nag;
    }
    if (comment !== null) {
      node2.comment = comment;
    }
    return node2;
  }
  function lineToTree(...nodes) {
    const [root, ...rest] = nodes;
    let parent = root;
    for (const child of rest) {
      if (child !== null) {
        parent.variations = [child, ...child.variations];
        child.variations = [];
        parent = child;
      }
    }
    return root;
  }
  function pgn(headers, game) {
    if (game.marker && game.marker.comment) {
      let node2 = game.root;
      while (true) {
        const next = node2.variations[0];
        if (!next) {
          node2.comment = game.marker.comment;
          break;
        }
        node2 = next;
      }
    }
    return {
      headers,
      root: game.root,
      result: (game.marker && game.marker.result) ?? void 0
    };
  }
  function peg$subclass(child, parent) {
    function C() {
      this.constructor = child;
    }
    C.prototype = parent.prototype;
    child.prototype = new C();
  }
  function peg$SyntaxError(message, expected, found, location2) {
    var self = Error.call(this, message);
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(self, peg$SyntaxError.prototype);
    }
    self.expected = expected;
    self.found = found;
    self.location = location2;
    self.name = "SyntaxError";
    return self;
  }
  peg$subclass(peg$SyntaxError, Error);
  function peg$padEnd(str, targetLength, padString) {
    padString = padString || " ";
    if (str.length > targetLength) {
      return str;
    }
    targetLength -= str.length;
    padString += padString.repeat(targetLength);
    return str + padString.slice(0, targetLength);
  }
  peg$SyntaxError.prototype.format = function(sources) {
    var str = "Error: " + this.message;
    if (this.location) {
      var src = null;
      var k;
      for (k = 0; k < sources.length; k++) {
        if (sources[k].source === this.location.source) {
          src = sources[k].text.split(/\r\n|\n|\r/g);
          break;
        }
      }
      var s = this.location.start;
      var offset_s = this.location.source && typeof this.location.source.offset === "function" ? this.location.source.offset(s) : s;
      var loc = this.location.source + ":" + offset_s.line + ":" + offset_s.column;
      if (src) {
        var e = this.location.end;
        var filler = peg$padEnd("", offset_s.line.toString().length, " ");
        var line = src[s.line - 1];
        var last = s.line === e.line ? e.column : line.length + 1;
        var hatLen = last - s.column || 1;
        str += "\n --> " + loc + "\n" + filler + " |\n" + offset_s.line + " | " + line + "\n" + filler + " | " + peg$padEnd("", s.column - 1, " ") + peg$padEnd("", hatLen, "^");
      } else {
        str += "\n at " + loc;
      }
    }
    return str;
  };
  peg$SyntaxError.buildMessage = function(expected, found) {
    var DESCRIBE_EXPECTATION_FNS = {
      literal: function(expectation) {
        return '"' + literalEscape(expectation.text) + '"';
      },
      class: function(expectation) {
        var escapedParts = expectation.parts.map(function(part) {
          return Array.isArray(part) ? classEscape(part[0]) + "-" + classEscape(part[1]) : classEscape(part);
        });
        return "[" + (expectation.inverted ? "^" : "") + escapedParts.join("") + "]";
      },
      any: function() {
        return "any character";
      },
      end: function() {
        return "end of input";
      },
      other: function(expectation) {
        return expectation.description;
      }
    };
    function hex(ch) {
      return ch.charCodeAt(0).toString(16).toUpperCase();
    }
    function literalEscape(s) {
      return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
        return "\\x0" + hex(ch);
      }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
        return "\\x" + hex(ch);
      });
    }
    function classEscape(s) {
      return s.replace(/\\/g, "\\\\").replace(/\]/g, "\\]").replace(/\^/g, "\\^").replace(/-/g, "\\-").replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
        return "\\x0" + hex(ch);
      }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
        return "\\x" + hex(ch);
      });
    }
    function describeExpectation(expectation) {
      return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
    }
    function describeExpected(expected2) {
      var descriptions = expected2.map(describeExpectation);
      var i, j;
      descriptions.sort();
      if (descriptions.length > 0) {
        for (i = 1, j = 1; i < descriptions.length; i++) {
          if (descriptions[i - 1] !== descriptions[i]) {
            descriptions[j] = descriptions[i];
            j++;
          }
        }
        descriptions.length = j;
      }
      switch (descriptions.length) {
        case 1:
          return descriptions[0];
        case 2:
          return descriptions[0] + " or " + descriptions[1];
        default:
          return descriptions.slice(0, -1).join(", ") + ", or " + descriptions[descriptions.length - 1];
      }
    }
    function describeFound(found2) {
      return found2 ? '"' + literalEscape(found2) + '"' : "end of input";
    }
    return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
  };
  function peg$parse(input, options) {
    options = options !== void 0 ? options : {};
    var peg$FAILED = {};
    var peg$source = options.grammarSource;
    var peg$startRuleFunctions = { pgn: peg$parsepgn };
    var peg$startRuleFunction = peg$parsepgn;
    var peg$c0 = "[";
    var peg$c1 = '"';
    var peg$c2 = "]";
    var peg$c3 = ".";
    var peg$c4 = "O-O-O";
    var peg$c5 = "O-O";
    var peg$c6 = "0-0-0";
    var peg$c7 = "0-0";
    var peg$c8 = "$";
    var peg$c9 = "{";
    var peg$c10 = "}";
    var peg$c11 = ";";
    var peg$c12 = "(";
    var peg$c13 = ")";
    var peg$c14 = "1-0";
    var peg$c15 = "0-1";
    var peg$c16 = "1/2-1/2";
    var peg$c17 = "*";
    var peg$r0 = /^[a-zA-Z]/;
    var peg$r1 = /^[^"]/;
    var peg$r2 = /^[0-9]/;
    var peg$r3 = /^[.]/;
    var peg$r4 = /^[a-zA-Z1-8\-=]/;
    var peg$r5 = /^[+#]/;
    var peg$r6 = /^[!?]/;
    var peg$r7 = /^[^}]/;
    var peg$r8 = /^[^\r\n]/;
    var peg$r9 = /^[ \t\r\n]/;
    var peg$e0 = peg$otherExpectation("tag pair");
    var peg$e1 = peg$literalExpectation("[", false);
    var peg$e2 = peg$literalExpectation('"', false);
    var peg$e3 = peg$literalExpectation("]", false);
    var peg$e4 = peg$otherExpectation("tag name");
    var peg$e5 = peg$classExpectation([["a", "z"], ["A", "Z"]], false, false);
    var peg$e6 = peg$otherExpectation("tag value");
    var peg$e7 = peg$classExpectation(['"'], true, false);
    var peg$e8 = peg$otherExpectation("move number");
    var peg$e9 = peg$classExpectation([["0", "9"]], false, false);
    var peg$e10 = peg$literalExpectation(".", false);
    var peg$e11 = peg$classExpectation(["."], false, false);
    var peg$e12 = peg$otherExpectation("standard algebraic notation");
    var peg$e13 = peg$literalExpectation("O-O-O", false);
    var peg$e14 = peg$literalExpectation("O-O", false);
    var peg$e15 = peg$literalExpectation("0-0-0", false);
    var peg$e16 = peg$literalExpectation("0-0", false);
    var peg$e17 = peg$classExpectation([["a", "z"], ["A", "Z"], ["1", "8"], "-", "="], false, false);
    var peg$e18 = peg$classExpectation(["+", "#"], false, false);
    var peg$e19 = peg$otherExpectation("suffix annotation");
    var peg$e20 = peg$classExpectation(["!", "?"], false, false);
    var peg$e21 = peg$otherExpectation("NAG");
    var peg$e22 = peg$literalExpectation("$", false);
    var peg$e23 = peg$otherExpectation("brace comment");
    var peg$e24 = peg$literalExpectation("{", false);
    var peg$e25 = peg$classExpectation(["}"], true, false);
    var peg$e26 = peg$literalExpectation("}", false);
    var peg$e27 = peg$otherExpectation("rest of line comment");
    var peg$e28 = peg$literalExpectation(";", false);
    var peg$e29 = peg$classExpectation(["\r", "\n"], true, false);
    var peg$e30 = peg$otherExpectation("variation");
    var peg$e31 = peg$literalExpectation("(", false);
    var peg$e32 = peg$literalExpectation(")", false);
    var peg$e33 = peg$otherExpectation("game termination marker");
    var peg$e34 = peg$literalExpectation("1-0", false);
    var peg$e35 = peg$literalExpectation("0-1", false);
    var peg$e36 = peg$literalExpectation("1/2-1/2", false);
    var peg$e37 = peg$literalExpectation("*", false);
    var peg$e38 = peg$otherExpectation("whitespace");
    var peg$e39 = peg$classExpectation([" ", "	", "\r", "\n"], false, false);
    var peg$f0 = function(headers, game) {
      return pgn(headers, game);
    };
    var peg$f1 = function(tagPairs) {
      return Object.fromEntries(tagPairs);
    };
    var peg$f2 = function(tagName, tagValue) {
      return [tagName, tagValue];
    };
    var peg$f3 = function(root, marker) {
      return { root, marker };
    };
    var peg$f4 = function(comment, moves) {
      return lineToTree(rootNode(comment), ...moves.flat());
    };
    var peg$f5 = function(san, suffix, nag, comment, variations) {
      return node(san, suffix, nag, comment, variations);
    };
    var peg$f6 = function(nag) {
      return nag;
    };
    var peg$f7 = function(comment) {
      return comment.replace(/[\r\n]+/g, " ");
    };
    var peg$f8 = function(comment) {
      return comment.trim();
    };
    var peg$f9 = function(line) {
      return line;
    };
    var peg$f10 = function(result, comment) {
      return { result, comment };
    };
    var peg$currPos = options.peg$currPos | 0;
    var peg$posDetailsCache = [{ line: 1, column: 1 }];
    var peg$maxFailPos = peg$currPos;
    var peg$maxFailExpected = options.peg$maxFailExpected || [];
    var peg$silentFails = options.peg$silentFails | 0;
    var peg$result;
    if (options.startRule) {
      if (!(options.startRule in peg$startRuleFunctions)) {
        throw new Error(`Can't start parsing from rule "` + options.startRule + '".');
      }
      peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
    }
    function peg$literalExpectation(text, ignoreCase) {
      return { type: "literal", text, ignoreCase };
    }
    function peg$classExpectation(parts, inverted, ignoreCase) {
      return { type: "class", parts, inverted, ignoreCase };
    }
    function peg$endExpectation() {
      return { type: "end" };
    }
    function peg$otherExpectation(description) {
      return { type: "other", description };
    }
    function peg$computePosDetails(pos) {
      var details = peg$posDetailsCache[pos];
      var p;
      if (details) {
        return details;
      } else {
        if (pos >= peg$posDetailsCache.length) {
          p = peg$posDetailsCache.length - 1;
        } else {
          p = pos;
          while (!peg$posDetailsCache[--p]) {
          }
        }
        details = peg$posDetailsCache[p];
        details = {
          line: details.line,
          column: details.column
        };
        while (p < pos) {
          if (input.charCodeAt(p) === 10) {
            details.line++;
            details.column = 1;
          } else {
            details.column++;
          }
          p++;
        }
        peg$posDetailsCache[pos] = details;
        return details;
      }
    }
    function peg$computeLocation(startPos, endPos, offset) {
      var startPosDetails = peg$computePosDetails(startPos);
      var endPosDetails = peg$computePosDetails(endPos);
      var res = {
        source: peg$source,
        start: {
          offset: startPos,
          line: startPosDetails.line,
          column: startPosDetails.column
        },
        end: {
          offset: endPos,
          line: endPosDetails.line,
          column: endPosDetails.column
        }
      };
      return res;
    }
    function peg$fail(expected) {
      if (peg$currPos < peg$maxFailPos) {
        return;
      }
      if (peg$currPos > peg$maxFailPos) {
        peg$maxFailPos = peg$currPos;
        peg$maxFailExpected = [];
      }
      peg$maxFailExpected.push(expected);
    }
    function peg$buildStructuredError(expected, found, location2) {
      return new peg$SyntaxError(
        peg$SyntaxError.buildMessage(expected, found),
        expected,
        found,
        location2
      );
    }
    function peg$parsepgn() {
      var s0, s1, s2;
      s0 = peg$currPos;
      s1 = peg$parsetagPairSection();
      s2 = peg$parsemoveTextSection();
      s0 = peg$f0(s1, s2);
      return s0;
    }
    function peg$parsetagPairSection() {
      var s0, s1, s2;
      s0 = peg$currPos;
      s1 = [];
      s2 = peg$parsetagPair();
      while (s2 !== peg$FAILED) {
        s1.push(s2);
        s2 = peg$parsetagPair();
      }
      s2 = peg$parse_();
      s0 = peg$f1(s1);
      return s0;
    }
    function peg$parsetagPair() {
      var s0, s2, s4, s6, s7, s8, s10;
      peg$silentFails++;
      s0 = peg$currPos;
      peg$parse_();
      if (input.charCodeAt(peg$currPos) === 91) {
        s2 = peg$c0;
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e1);
        }
      }
      if (s2 !== peg$FAILED) {
        peg$parse_();
        s4 = peg$parsetagName();
        if (s4 !== peg$FAILED) {
          peg$parse_();
          if (input.charCodeAt(peg$currPos) === 34) {
            s6 = peg$c1;
            peg$currPos++;
          } else {
            s6 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e2);
            }
          }
          if (s6 !== peg$FAILED) {
            s7 = peg$parsetagValue();
            if (input.charCodeAt(peg$currPos) === 34) {
              s8 = peg$c1;
              peg$currPos++;
            } else {
              s8 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e2);
              }
            }
            if (s8 !== peg$FAILED) {
              peg$parse_();
              if (input.charCodeAt(peg$currPos) === 93) {
                s10 = peg$c2;
                peg$currPos++;
              } else {
                s10 = peg$FAILED;
                if (peg$silentFails === 0) {
                  peg$fail(peg$e3);
                }
              }
              if (s10 !== peg$FAILED) {
                s0 = peg$f2(s4, s7);
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        if (peg$silentFails === 0) {
          peg$fail(peg$e0);
        }
      }
      return s0;
    }
    function peg$parsetagName() {
      var s0, s1, s2;
      peg$silentFails++;
      s0 = peg$currPos;
      s1 = [];
      s2 = input.charAt(peg$currPos);
      if (peg$r0.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e5);
        }
      }
      if (s2 !== peg$FAILED) {
        while (s2 !== peg$FAILED) {
          s1.push(s2);
          s2 = input.charAt(peg$currPos);
          if (peg$r0.test(s2)) {
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e5);
            }
          }
        }
      } else {
        s1 = peg$FAILED;
      }
      if (s1 !== peg$FAILED) {
        s0 = input.substring(s0, peg$currPos);
      } else {
        s0 = s1;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e4);
        }
      }
      return s0;
    }
    function peg$parsetagValue() {
      var s0, s1, s2;
      peg$silentFails++;
      s0 = peg$currPos;
      s1 = [];
      s2 = input.charAt(peg$currPos);
      if (peg$r1.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e7);
        }
      }
      while (s2 !== peg$FAILED) {
        s1.push(s2);
        s2 = input.charAt(peg$currPos);
        if (peg$r1.test(s2)) {
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e7);
          }
        }
      }
      s0 = input.substring(s0, peg$currPos);
      peg$silentFails--;
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e6);
      }
      return s0;
    }
    function peg$parsemoveTextSection() {
      var s0, s1, s3;
      s0 = peg$currPos;
      s1 = peg$parseline();
      peg$parse_();
      s3 = peg$parsegameTerminationMarker();
      if (s3 === peg$FAILED) {
        s3 = null;
      }
      peg$parse_();
      s0 = peg$f3(s1, s3);
      return s0;
    }
    function peg$parseline() {
      var s0, s1, s2, s3;
      s0 = peg$currPos;
      s1 = peg$parsecomment();
      if (s1 === peg$FAILED) {
        s1 = null;
      }
      s2 = [];
      s3 = peg$parsemove();
      while (s3 !== peg$FAILED) {
        s2.push(s3);
        s3 = peg$parsemove();
      }
      s0 = peg$f4(s1, s2);
      return s0;
    }
    function peg$parsemove() {
      var s0, s4, s5, s6, s7, s8, s9, s10;
      s0 = peg$currPos;
      peg$parse_();
      peg$parsemoveNumber();
      peg$parse_();
      s4 = peg$parsesan();
      if (s4 !== peg$FAILED) {
        s5 = peg$parsesuffixAnnotation();
        if (s5 === peg$FAILED) {
          s5 = null;
        }
        s6 = [];
        s7 = peg$parsenag();
        while (s7 !== peg$FAILED) {
          s6.push(s7);
          s7 = peg$parsenag();
        }
        s7 = peg$parse_();
        s8 = peg$parsecomment();
        if (s8 === peg$FAILED) {
          s8 = null;
        }
        s9 = [];
        s10 = peg$parsevariation();
        while (s10 !== peg$FAILED) {
          s9.push(s10);
          s10 = peg$parsevariation();
        }
        s0 = peg$f5(s4, s5, s6, s8, s9);
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      return s0;
    }
    function peg$parsemoveNumber() {
      var s0, s1, s2, s3, s4, s5;
      peg$silentFails++;
      s0 = peg$currPos;
      s1 = [];
      s2 = input.charAt(peg$currPos);
      if (peg$r2.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e9);
        }
      }
      while (s2 !== peg$FAILED) {
        s1.push(s2);
        s2 = input.charAt(peg$currPos);
        if (peg$r2.test(s2)) {
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e9);
          }
        }
      }
      if (input.charCodeAt(peg$currPos) === 46) {
        s2 = peg$c3;
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e10);
        }
      }
      if (s2 !== peg$FAILED) {
        s3 = peg$parse_();
        s4 = [];
        s5 = input.charAt(peg$currPos);
        if (peg$r3.test(s5)) {
          peg$currPos++;
        } else {
          s5 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e11);
          }
        }
        while (s5 !== peg$FAILED) {
          s4.push(s5);
          s5 = input.charAt(peg$currPos);
          if (peg$r3.test(s5)) {
            peg$currPos++;
          } else {
            s5 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e11);
            }
          }
        }
        s1 = [s1, s2, s3, s4];
        s0 = s1;
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e8);
        }
      }
      return s0;
    }
    function peg$parsesan() {
      var s0, s1, s2, s3, s4, s5;
      peg$silentFails++;
      s0 = peg$currPos;
      s1 = peg$currPos;
      if (input.substr(peg$currPos, 5) === peg$c4) {
        s2 = peg$c4;
        peg$currPos += 5;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e13);
        }
      }
      if (s2 === peg$FAILED) {
        if (input.substr(peg$currPos, 3) === peg$c5) {
          s2 = peg$c5;
          peg$currPos += 3;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e14);
          }
        }
        if (s2 === peg$FAILED) {
          if (input.substr(peg$currPos, 5) === peg$c6) {
            s2 = peg$c6;
            peg$currPos += 5;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e15);
            }
          }
          if (s2 === peg$FAILED) {
            if (input.substr(peg$currPos, 3) === peg$c7) {
              s2 = peg$c7;
              peg$currPos += 3;
            } else {
              s2 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e16);
              }
            }
            if (s2 === peg$FAILED) {
              s2 = peg$currPos;
              s3 = input.charAt(peg$currPos);
              if (peg$r0.test(s3)) {
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) {
                  peg$fail(peg$e5);
                }
              }
              if (s3 !== peg$FAILED) {
                s4 = [];
                s5 = input.charAt(peg$currPos);
                if (peg$r4.test(s5)) {
                  peg$currPos++;
                } else {
                  s5 = peg$FAILED;
                  if (peg$silentFails === 0) {
                    peg$fail(peg$e17);
                  }
                }
                if (s5 !== peg$FAILED) {
                  while (s5 !== peg$FAILED) {
                    s4.push(s5);
                    s5 = input.charAt(peg$currPos);
                    if (peg$r4.test(s5)) {
                      peg$currPos++;
                    } else {
                      s5 = peg$FAILED;
                      if (peg$silentFails === 0) {
                        peg$fail(peg$e17);
                      }
                    }
                  }
                } else {
                  s4 = peg$FAILED;
                }
                if (s4 !== peg$FAILED) {
                  s3 = [s3, s4];
                  s2 = s3;
                } else {
                  peg$currPos = s2;
                  s2 = peg$FAILED;
                }
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            }
          }
        }
      }
      if (s2 !== peg$FAILED) {
        s3 = input.charAt(peg$currPos);
        if (peg$r5.test(s3)) {
          peg$currPos++;
        } else {
          s3 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e18);
          }
        }
        if (s3 === peg$FAILED) {
          s3 = null;
        }
        s2 = [s2, s3];
        s1 = s2;
      } else {
        peg$currPos = s1;
        s1 = peg$FAILED;
      }
      if (s1 !== peg$FAILED) {
        s0 = input.substring(s0, peg$currPos);
      } else {
        s0 = s1;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e12);
        }
      }
      return s0;
    }
    function peg$parsesuffixAnnotation() {
      var s0, s1, s2;
      peg$silentFails++;
      s0 = peg$currPos;
      s1 = [];
      s2 = input.charAt(peg$currPos);
      if (peg$r6.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e20);
        }
      }
      while (s2 !== peg$FAILED) {
        s1.push(s2);
        if (s1.length >= 2) {
          s2 = peg$FAILED;
        } else {
          s2 = input.charAt(peg$currPos);
          if (peg$r6.test(s2)) {
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e20);
            }
          }
        }
      }
      if (s1.length < 1) {
        peg$currPos = s0;
        s0 = peg$FAILED;
      } else {
        s0 = s1;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e19);
        }
      }
      return s0;
    }
    function peg$parsenag() {
      var s0, s2, s3, s4, s5;
      peg$silentFails++;
      s0 = peg$currPos;
      peg$parse_();
      if (input.charCodeAt(peg$currPos) === 36) {
        s2 = peg$c8;
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e22);
        }
      }
      if (s2 !== peg$FAILED) {
        s3 = peg$currPos;
        s4 = [];
        s5 = input.charAt(peg$currPos);
        if (peg$r2.test(s5)) {
          peg$currPos++;
        } else {
          s5 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e9);
          }
        }
        if (s5 !== peg$FAILED) {
          while (s5 !== peg$FAILED) {
            s4.push(s5);
            s5 = input.charAt(peg$currPos);
            if (peg$r2.test(s5)) {
              peg$currPos++;
            } else {
              s5 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e9);
              }
            }
          }
        } else {
          s4 = peg$FAILED;
        }
        if (s4 !== peg$FAILED) {
          s3 = input.substring(s3, peg$currPos);
        } else {
          s3 = s4;
        }
        if (s3 !== peg$FAILED) {
          s0 = peg$f6(s3);
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        if (peg$silentFails === 0) {
          peg$fail(peg$e21);
        }
      }
      return s0;
    }
    function peg$parsecomment() {
      var s0;
      s0 = peg$parsebraceComment();
      if (s0 === peg$FAILED) {
        s0 = peg$parserestOfLineComment();
      }
      return s0;
    }
    function peg$parsebraceComment() {
      var s0, s1, s2, s3, s4;
      peg$silentFails++;
      s0 = peg$currPos;
      if (input.charCodeAt(peg$currPos) === 123) {
        s1 = peg$c9;
        peg$currPos++;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e24);
        }
      }
      if (s1 !== peg$FAILED) {
        s2 = peg$currPos;
        s3 = [];
        s4 = input.charAt(peg$currPos);
        if (peg$r7.test(s4)) {
          peg$currPos++;
        } else {
          s4 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e25);
          }
        }
        while (s4 !== peg$FAILED) {
          s3.push(s4);
          s4 = input.charAt(peg$currPos);
          if (peg$r7.test(s4)) {
            peg$currPos++;
          } else {
            s4 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e25);
            }
          }
        }
        s2 = input.substring(s2, peg$currPos);
        if (input.charCodeAt(peg$currPos) === 125) {
          s3 = peg$c10;
          peg$currPos++;
        } else {
          s3 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e26);
          }
        }
        if (s3 !== peg$FAILED) {
          s0 = peg$f7(s2);
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e23);
        }
      }
      return s0;
    }
    function peg$parserestOfLineComment() {
      var s0, s1, s2, s3, s4;
      peg$silentFails++;
      s0 = peg$currPos;
      if (input.charCodeAt(peg$currPos) === 59) {
        s1 = peg$c11;
        peg$currPos++;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e28);
        }
      }
      if (s1 !== peg$FAILED) {
        s2 = peg$currPos;
        s3 = [];
        s4 = input.charAt(peg$currPos);
        if (peg$r8.test(s4)) {
          peg$currPos++;
        } else {
          s4 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e29);
          }
        }
        while (s4 !== peg$FAILED) {
          s3.push(s4);
          s4 = input.charAt(peg$currPos);
          if (peg$r8.test(s4)) {
            peg$currPos++;
          } else {
            s4 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e29);
            }
          }
        }
        s2 = input.substring(s2, peg$currPos);
        s0 = peg$f8(s2);
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e27);
        }
      }
      return s0;
    }
    function peg$parsevariation() {
      var s0, s2, s3, s5;
      peg$silentFails++;
      s0 = peg$currPos;
      peg$parse_();
      if (input.charCodeAt(peg$currPos) === 40) {
        s2 = peg$c12;
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e31);
        }
      }
      if (s2 !== peg$FAILED) {
        s3 = peg$parseline();
        if (s3 !== peg$FAILED) {
          peg$parse_();
          if (input.charCodeAt(peg$currPos) === 41) {
            s5 = peg$c13;
            peg$currPos++;
          } else {
            s5 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e32);
            }
          }
          if (s5 !== peg$FAILED) {
            s0 = peg$f9(s3);
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        if (peg$silentFails === 0) {
          peg$fail(peg$e30);
        }
      }
      return s0;
    }
    function peg$parsegameTerminationMarker() {
      var s0, s1, s3;
      peg$silentFails++;
      s0 = peg$currPos;
      if (input.substr(peg$currPos, 3) === peg$c14) {
        s1 = peg$c14;
        peg$currPos += 3;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e34);
        }
      }
      if (s1 === peg$FAILED) {
        if (input.substr(peg$currPos, 3) === peg$c15) {
          s1 = peg$c15;
          peg$currPos += 3;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e35);
          }
        }
        if (s1 === peg$FAILED) {
          if (input.substr(peg$currPos, 7) === peg$c16) {
            s1 = peg$c16;
            peg$currPos += 7;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e36);
            }
          }
          if (s1 === peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 42) {
              s1 = peg$c17;
              peg$currPos++;
            } else {
              s1 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e37);
              }
            }
          }
        }
      }
      if (s1 !== peg$FAILED) {
        peg$parse_();
        s3 = peg$parsecomment();
        if (s3 === peg$FAILED) {
          s3 = null;
        }
        s0 = peg$f10(s1, s3);
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
      peg$silentFails--;
      if (s0 === peg$FAILED) {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e33);
        }
      }
      return s0;
    }
    function peg$parse_() {
      var s0, s1;
      peg$silentFails++;
      s0 = [];
      s1 = input.charAt(peg$currPos);
      if (peg$r9.test(s1)) {
        peg$currPos++;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e39);
        }
      }
      while (s1 !== peg$FAILED) {
        s0.push(s1);
        s1 = input.charAt(peg$currPos);
        if (peg$r9.test(s1)) {
          peg$currPos++;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e39);
          }
        }
      }
      peg$silentFails--;
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e38);
      }
      return s0;
    }
    peg$result = peg$startRuleFunction();
    if (options.peg$library) {
      return (
        /** @type {any} */
        {
          peg$result,
          peg$currPos,
          peg$FAILED,
          peg$maxFailExpected,
          peg$maxFailPos
        }
      );
    }
    if (peg$result !== peg$FAILED && peg$currPos === input.length) {
      return peg$result;
    } else {
      if (peg$result !== peg$FAILED && peg$currPos < input.length) {
        peg$fail(peg$endExpectation());
      }
      throw peg$buildStructuredError(
        peg$maxFailExpected,
        peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,
        peg$maxFailPos < input.length ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1) : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)
      );
    }
  }
  var MASK64 = 0xffffffffffffffffn;
  function rotl(x, k) {
    return (x << k | x >> 64n - k) & 0xffffffffffffffffn;
  }
  function wrappingMul(x, y) {
    return x * y & MASK64;
  }
  function xoroshiro128(state2) {
    return function() {
      let s0 = BigInt(state2 & MASK64);
      let s1 = BigInt(state2 >> 64n & MASK64);
      const result = wrappingMul(rotl(wrappingMul(s0, 5n), 7n), 9n);
      s1 ^= s0;
      s0 = (rotl(s0, 24n) ^ s1 ^ s1 << 16n) & MASK64;
      s1 = rotl(s1, 37n);
      state2 = s1 << 64n | s0;
      return result;
    };
  }
  var rand = xoroshiro128(0xa187eb39cdcaed8f31c4b365b102e01en);
  var PIECE_KEYS = Array.from({ length: 2 }, () => Array.from({ length: 6 }, () => Array.from({ length: 128 }, () => rand())));
  var EP_KEYS = Array.from({ length: 8 }, () => rand());
  var CASTLING_KEYS = Array.from({ length: 16 }, () => rand());
  var SIDE_KEY = rand();
  var WHITE = "w";
  var BLACK = "b";
  var PAWN = "p";
  var KNIGHT = "n";
  var BISHOP = "b";
  var ROOK = "r";
  var QUEEN = "q";
  var KING = "k";
  var DEFAULT_POSITION = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  var Move = class {
    color;
    from;
    to;
    piece;
    captured;
    promotion;
    /**
     * @deprecated This field is deprecated and will be removed in version 2.0.0.
     * Please use move descriptor functions instead: `isCapture`, `isPromotion`,
     * `isEnPassant`, `isKingsideCastle`, `isQueensideCastle`, `isCastle`, and
     * `isBigPawn`
     */
    flags;
    san;
    lan;
    before;
    after;
    constructor(chess, internal) {
      const { color, piece, from, to, flags, captured, promotion } = internal;
      const fromAlgebraic = algebraic(from);
      const toAlgebraic = algebraic(to);
      this.color = color;
      this.piece = piece;
      this.from = fromAlgebraic;
      this.to = toAlgebraic;
      this.san = chess["_moveToSan"](internal, chess["_moves"]({ legal: true }));
      this.lan = fromAlgebraic + toAlgebraic;
      this.before = chess.fen();
      chess["_makeMove"](internal);
      this.after = chess.fen();
      chess["_undoMove"]();
      this.flags = "";
      for (const flag in BITS) {
        if (BITS[flag] & flags) {
          this.flags += FLAGS[flag];
        }
      }
      if (captured) {
        this.captured = captured;
      }
      if (promotion) {
        this.promotion = promotion;
        this.lan += promotion;
      }
    }
    isCapture() {
      return this.flags.indexOf(FLAGS["CAPTURE"]) > -1;
    }
    isPromotion() {
      return this.flags.indexOf(FLAGS["PROMOTION"]) > -1;
    }
    isEnPassant() {
      return this.flags.indexOf(FLAGS["EP_CAPTURE"]) > -1;
    }
    isKingsideCastle() {
      return this.flags.indexOf(FLAGS["KSIDE_CASTLE"]) > -1;
    }
    isQueensideCastle() {
      return this.flags.indexOf(FLAGS["QSIDE_CASTLE"]) > -1;
    }
    isBigPawn() {
      return this.flags.indexOf(FLAGS["BIG_PAWN"]) > -1;
    }
  };
  var EMPTY = -1;
  var FLAGS = {
    NORMAL: "n",
    CAPTURE: "c",
    BIG_PAWN: "b",
    EP_CAPTURE: "e",
    PROMOTION: "p",
    KSIDE_CASTLE: "k",
    QSIDE_CASTLE: "q",
    NULL_MOVE: "-"
  };
  var BITS = {
    NORMAL: 1,
    CAPTURE: 2,
    BIG_PAWN: 4,
    EP_CAPTURE: 8,
    PROMOTION: 16,
    KSIDE_CASTLE: 32,
    QSIDE_CASTLE: 64,
    NULL_MOVE: 128
  };
  var SEVEN_TAG_ROSTER = {
    Event: "?",
    Site: "?",
    Date: "????.??.??",
    Round: "?",
    White: "?",
    Black: "?",
    Result: "*"
  };
  var SUPLEMENTAL_TAGS = {
    WhiteTitle: null,
    BlackTitle: null,
    WhiteElo: null,
    BlackElo: null,
    WhiteUSCF: null,
    BlackUSCF: null,
    WhiteNA: null,
    BlackNA: null,
    WhiteType: null,
    BlackType: null,
    EventDate: null,
    EventSponsor: null,
    Section: null,
    Stage: null,
    Board: null,
    Opening: null,
    Variation: null,
    SubVariation: null,
    ECO: null,
    NIC: null,
    Time: null,
    UTCTime: null,
    UTCDate: null,
    TimeControl: null,
    SetUp: null,
    FEN: null,
    Termination: null,
    Annotator: null,
    Mode: null,
    PlyCount: null
  };
  var HEADER_TEMPLATE = {
    ...SEVEN_TAG_ROSTER,
    ...SUPLEMENTAL_TAGS
  };
  var Ox88 = {
    a8: 0,
    b8: 1,
    c8: 2,
    d8: 3,
    e8: 4,
    f8: 5,
    g8: 6,
    h8: 7,
    a7: 16,
    b7: 17,
    c7: 18,
    d7: 19,
    e7: 20,
    f7: 21,
    g7: 22,
    h7: 23,
    a6: 32,
    b6: 33,
    c6: 34,
    d6: 35,
    e6: 36,
    f6: 37,
    g6: 38,
    h6: 39,
    a5: 48,
    b5: 49,
    c5: 50,
    d5: 51,
    e5: 52,
    f5: 53,
    g5: 54,
    h5: 55,
    a4: 64,
    b4: 65,
    c4: 66,
    d4: 67,
    e4: 68,
    f4: 69,
    g4: 70,
    h4: 71,
    a3: 80,
    b3: 81,
    c3: 82,
    d3: 83,
    e3: 84,
    f3: 85,
    g3: 86,
    h3: 87,
    a2: 96,
    b2: 97,
    c2: 98,
    d2: 99,
    e2: 100,
    f2: 101,
    g2: 102,
    h2: 103,
    a1: 112,
    b1: 113,
    c1: 114,
    d1: 115,
    e1: 116,
    f1: 117,
    g1: 118,
    h1: 119
  };
  var PAWN_OFFSETS = {
    b: [16, 32, 17, 15],
    w: [-16, -32, -17, -15]
  };
  var PIECE_OFFSETS = {
    n: [-18, -33, -31, -14, 18, 33, 31, 14],
    b: [-17, -15, 17, 15],
    r: [-16, 1, 16, -1],
    q: [-17, -16, -15, 1, 17, 16, 15, -1],
    k: [-17, -16, -15, 1, 17, 16, 15, -1]
  };
  var ATTACKS = [
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    24,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    2,
    24,
    2,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    2,
    53,
    56,
    53,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    24,
    24,
    24,
    24,
    24,
    24,
    56,
    0,
    56,
    24,
    24,
    24,
    24,
    24,
    24,
    0,
    0,
    0,
    0,
    0,
    0,
    2,
    53,
    56,
    53,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    2,
    24,
    2,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    24,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    0,
    0,
    20,
    0,
    0,
    20,
    0,
    0,
    0,
    0,
    0,
    0,
    24,
    0,
    0,
    0,
    0,
    0,
    0,
    20
  ];
  var RAYS = [
    17,
    0,
    0,
    0,
    0,
    0,
    0,
    16,
    0,
    0,
    0,
    0,
    0,
    0,
    15,
    0,
    0,
    17,
    0,
    0,
    0,
    0,
    0,
    16,
    0,
    0,
    0,
    0,
    0,
    15,
    0,
    0,
    0,
    0,
    17,
    0,
    0,
    0,
    0,
    16,
    0,
    0,
    0,
    0,
    15,
    0,
    0,
    0,
    0,
    0,
    0,
    17,
    0,
    0,
    0,
    16,
    0,
    0,
    0,
    15,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    17,
    0,
    0,
    16,
    0,
    0,
    15,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    17,
    0,
    16,
    0,
    15,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    17,
    16,
    15,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    0,
    -1,
    -1,
    -1,
    -1,
    -1,
    -1,
    -1,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    -15,
    -16,
    -17,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    -15,
    0,
    -16,
    0,
    -17,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    -15,
    0,
    0,
    -16,
    0,
    0,
    -17,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    -15,
    0,
    0,
    0,
    -16,
    0,
    0,
    0,
    -17,
    0,
    0,
    0,
    0,
    0,
    0,
    -15,
    0,
    0,
    0,
    0,
    -16,
    0,
    0,
    0,
    0,
    -17,
    0,
    0,
    0,
    0,
    -15,
    0,
    0,
    0,
    0,
    0,
    -16,
    0,
    0,
    0,
    0,
    0,
    -17,
    0,
    0,
    -15,
    0,
    0,
    0,
    0,
    0,
    0,
    -16,
    0,
    0,
    0,
    0,
    0,
    0,
    -17
  ];
  var PIECE_MASKS = { p: 1, n: 2, b: 4, r: 8, q: 16, k: 32 };
  var SYMBOLS = "pnbrqkPNBRQK";
  var PROMOTIONS = [KNIGHT, BISHOP, ROOK, QUEEN];
  var RANK_1 = 7;
  var RANK_2 = 6;
  var RANK_7 = 1;
  var RANK_8 = 0;
  var SIDES = {
    [KING]: BITS.KSIDE_CASTLE,
    [QUEEN]: BITS.QSIDE_CASTLE
  };
  var ROOKS = {
    w: [
      { square: Ox88.a1, flag: BITS.QSIDE_CASTLE },
      { square: Ox88.h1, flag: BITS.KSIDE_CASTLE }
    ],
    b: [
      { square: Ox88.a8, flag: BITS.QSIDE_CASTLE },
      { square: Ox88.h8, flag: BITS.KSIDE_CASTLE }
    ]
  };
  var SECOND_RANK = { b: RANK_7, w: RANK_2 };
  var SAN_NULLMOVE = "--";
  function rank(square) {
    return square >> 4;
  }
  function file(square) {
    return square & 15;
  }
  function isDigit(c) {
    return "0123456789".indexOf(c) !== -1;
  }
  function algebraic(square) {
    const f = file(square);
    const r = rank(square);
    return "abcdefgh".substring(f, f + 1) + "87654321".substring(r, r + 1);
  }
  function swapColor(color) {
    return color === WHITE ? BLACK : WHITE;
  }
  function validateFen(fen) {
    const tokens = fen.split(/\s+/);
    if (tokens.length !== 6) {
      return {
        ok: false,
        error: "Invalid FEN: must contain six space-delimited fields"
      };
    }
    const moveNumber = parseInt(tokens[5], 10);
    if (isNaN(moveNumber) || moveNumber <= 0) {
      return {
        ok: false,
        error: "Invalid FEN: move number must be a positive integer"
      };
    }
    const halfMoves = parseInt(tokens[4], 10);
    if (isNaN(halfMoves) || halfMoves < 0) {
      return {
        ok: false,
        error: "Invalid FEN: half move counter number must be a non-negative integer"
      };
    }
    if (!/^(-|[abcdefgh][36])$/.test(tokens[3])) {
      return { ok: false, error: "Invalid FEN: en-passant square is invalid" };
    }
    if (/[^kKqQ-]/.test(tokens[2])) {
      return { ok: false, error: "Invalid FEN: castling availability is invalid" };
    }
    if (!/^(w|b)$/.test(tokens[1])) {
      return { ok: false, error: "Invalid FEN: side-to-move is invalid" };
    }
    const rows = tokens[0].split("/");
    if (rows.length !== 8) {
      return {
        ok: false,
        error: "Invalid FEN: piece data does not contain 8 '/'-delimited rows"
      };
    }
    for (let i = 0; i < rows.length; i++) {
      let sumFields = 0;
      let previousWasNumber = false;
      for (let k = 0; k < rows[i].length; k++) {
        if (isDigit(rows[i][k])) {
          if (previousWasNumber) {
            return {
              ok: false,
              error: "Invalid FEN: piece data is invalid (consecutive number)"
            };
          }
          sumFields += parseInt(rows[i][k], 10);
          previousWasNumber = true;
        } else {
          if (!/^[prnbqkPRNBQK]$/.test(rows[i][k])) {
            return {
              ok: false,
              error: "Invalid FEN: piece data is invalid (invalid piece)"
            };
          }
          sumFields += 1;
          previousWasNumber = false;
        }
      }
      if (sumFields !== 8) {
        return {
          ok: false,
          error: "Invalid FEN: piece data is invalid (too many squares in rank)"
        };
      }
    }
    if (tokens[3][1] == "3" && tokens[1] == "w" || tokens[3][1] == "6" && tokens[1] == "b") {
      return { ok: false, error: "Invalid FEN: illegal en-passant square" };
    }
    const kings = [
      { color: "white", regex: /K/g },
      { color: "black", regex: /k/g }
    ];
    for (const { color, regex } of kings) {
      if (!regex.test(tokens[0])) {
        return { ok: false, error: `Invalid FEN: missing ${color} king` };
      }
      if ((tokens[0].match(regex) || []).length > 1) {
        return { ok: false, error: `Invalid FEN: too many ${color} kings` };
      }
    }
    if (Array.from(rows[0] + rows[7]).some((char) => char.toUpperCase() === "P")) {
      return {
        ok: false,
        error: "Invalid FEN: some pawns are on the edge rows"
      };
    }
    return { ok: true };
  }
  function getDisambiguator(move, moves) {
    const from = move.from;
    const to = move.to;
    const piece = move.piece;
    let ambiguities = 0;
    let sameRank = 0;
    let sameFile = 0;
    for (let i = 0, len = moves.length; i < len; i++) {
      const ambigFrom = moves[i].from;
      const ambigTo = moves[i].to;
      const ambigPiece = moves[i].piece;
      if (piece === ambigPiece && from !== ambigFrom && to === ambigTo) {
        ambiguities++;
        if (rank(from) === rank(ambigFrom)) {
          sameRank++;
        }
        if (file(from) === file(ambigFrom)) {
          sameFile++;
        }
      }
    }
    if (ambiguities > 0) {
      if (sameRank > 0 && sameFile > 0) {
        return algebraic(from);
      } else if (sameFile > 0) {
        return algebraic(from).charAt(1);
      } else {
        return algebraic(from).charAt(0);
      }
    }
    return "";
  }
  function addMove(moves, color, from, to, piece, captured = void 0, flags = BITS.NORMAL) {
    const r = rank(to);
    if (piece === PAWN && (r === RANK_1 || r === RANK_8)) {
      for (let i = 0; i < PROMOTIONS.length; i++) {
        const promotion = PROMOTIONS[i];
        moves.push({
          color,
          from,
          to,
          piece,
          captured,
          promotion,
          flags: flags | BITS.PROMOTION
        });
      }
    } else {
      moves.push({
        color,
        from,
        to,
        piece,
        captured,
        flags
      });
    }
  }
  function inferPieceType(san) {
    let pieceType = san.charAt(0);
    if (pieceType >= "a" && pieceType <= "h") {
      const matches = san.match(/[a-h]\d.*[a-h]\d/);
      if (matches) {
        return void 0;
      }
      return PAWN;
    }
    pieceType = pieceType.toLowerCase();
    if (pieceType === "o") {
      return KING;
    }
    return pieceType;
  }
  function strippedSan(move) {
    return move.replace(/=/, "").replace(/[+#]?[?!]*$/, "");
  }
  var Chess = class {
    _board = new Array(128);
    _turn = WHITE;
    _header = {};
    _kings = { w: EMPTY, b: EMPTY };
    _epSquare = -1;
    _halfMoves = 0;
    _moveNumber = 0;
    _history = [];
    _comments = {};
    _castling = { w: 0, b: 0 };
    _hash = 0n;
    // tracks number of times a position has been seen for repetition checking
    _positionCount = /* @__PURE__ */ new Map();
    constructor(fen = DEFAULT_POSITION, { skipValidation = false } = {}) {
      this.load(fen, { skipValidation });
    }
    clear({ preserveHeaders = false } = {}) {
      this._board = new Array(128);
      this._kings = { w: EMPTY, b: EMPTY };
      this._turn = WHITE;
      this._castling = { w: 0, b: 0 };
      this._epSquare = EMPTY;
      this._halfMoves = 0;
      this._moveNumber = 1;
      this._history = [];
      this._comments = {};
      this._header = preserveHeaders ? this._header : { ...HEADER_TEMPLATE };
      this._hash = this._computeHash();
      this._positionCount = /* @__PURE__ */ new Map();
      this._header["SetUp"] = null;
      this._header["FEN"] = null;
    }
    load(fen, { skipValidation = false, preserveHeaders = false } = {}) {
      let tokens = fen.split(/\s+/);
      if (tokens.length >= 2 && tokens.length < 6) {
        const adjustments = ["-", "-", "0", "1"];
        fen = tokens.concat(adjustments.slice(-(6 - tokens.length))).join(" ");
      }
      tokens = fen.split(/\s+/);
      if (!skipValidation) {
        const { ok, error } = validateFen(fen);
        if (!ok) {
          throw new Error(error);
        }
      }
      const position = tokens[0];
      let square = 0;
      this.clear({ preserveHeaders });
      for (let i = 0; i < position.length; i++) {
        const piece = position.charAt(i);
        if (piece === "/") {
          square += 8;
        } else if (isDigit(piece)) {
          square += parseInt(piece, 10);
        } else {
          const color = piece < "a" ? WHITE : BLACK;
          this._put({ type: piece.toLowerCase(), color }, algebraic(square));
          square++;
        }
      }
      this._turn = tokens[1];
      if (tokens[2].indexOf("K") > -1) {
        this._castling.w |= BITS.KSIDE_CASTLE;
      }
      if (tokens[2].indexOf("Q") > -1) {
        this._castling.w |= BITS.QSIDE_CASTLE;
      }
      if (tokens[2].indexOf("k") > -1) {
        this._castling.b |= BITS.KSIDE_CASTLE;
      }
      if (tokens[2].indexOf("q") > -1) {
        this._castling.b |= BITS.QSIDE_CASTLE;
      }
      this._epSquare = tokens[3] === "-" ? EMPTY : Ox88[tokens[3]];
      this._halfMoves = parseInt(tokens[4], 10);
      this._moveNumber = parseInt(tokens[5], 10);
      this._hash = this._computeHash();
      this._updateSetup(fen);
      this._incPositionCount();
    }
    fen({ forceEnpassantSquare = false } = {}) {
      let empty = 0;
      let fen = "";
      for (let i = Ox88.a8; i <= Ox88.h1; i++) {
        if (this._board[i]) {
          if (empty > 0) {
            fen += empty;
            empty = 0;
          }
          const { color, type: piece } = this._board[i];
          fen += color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
        } else {
          empty++;
        }
        if (i + 1 & 136) {
          if (empty > 0) {
            fen += empty;
          }
          if (i !== Ox88.h1) {
            fen += "/";
          }
          empty = 0;
          i += 8;
        }
      }
      let castling = "";
      if (this._castling[WHITE] & BITS.KSIDE_CASTLE) {
        castling += "K";
      }
      if (this._castling[WHITE] & BITS.QSIDE_CASTLE) {
        castling += "Q";
      }
      if (this._castling[BLACK] & BITS.KSIDE_CASTLE) {
        castling += "k";
      }
      if (this._castling[BLACK] & BITS.QSIDE_CASTLE) {
        castling += "q";
      }
      castling = castling || "-";
      let epSquare = "-";
      if (this._epSquare !== EMPTY) {
        if (forceEnpassantSquare) {
          epSquare = algebraic(this._epSquare);
        } else {
          const bigPawnSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);
          const squares = [bigPawnSquare + 1, bigPawnSquare - 1];
          for (const square of squares) {
            if (square & 136) {
              continue;
            }
            const color = this._turn;
            if (this._board[square]?.color === color && this._board[square]?.type === PAWN) {
              this._makeMove({
                color,
                from: square,
                to: this._epSquare,
                piece: PAWN,
                captured: PAWN,
                flags: BITS.EP_CAPTURE
              });
              const isLegal = !this._isKingAttacked(color);
              this._undoMove();
              if (isLegal) {
                epSquare = algebraic(this._epSquare);
                break;
              }
            }
          }
        }
      }
      return [
        fen,
        this._turn,
        castling,
        epSquare,
        this._halfMoves,
        this._moveNumber
      ].join(" ");
    }
    _pieceKey(i) {
      if (!this._board[i]) {
        return 0n;
      }
      const { color, type } = this._board[i];
      const colorIndex = {
        w: 0,
        b: 1
      }[color];
      const typeIndex = {
        p: 0,
        n: 1,
        b: 2,
        r: 3,
        q: 4,
        k: 5
      }[type];
      return PIECE_KEYS[colorIndex][typeIndex][i];
    }
    _epKey() {
      return this._epSquare === EMPTY ? 0n : EP_KEYS[this._epSquare & 7];
    }
    _castlingKey() {
      const index = this._castling.w >> 5 | this._castling.b >> 3;
      return CASTLING_KEYS[index];
    }
    _computeHash() {
      let hash = 0n;
      for (let i = Ox88.a8; i <= Ox88.h1; i++) {
        if (i & 136) {
          i += 7;
          continue;
        }
        if (this._board[i]) {
          hash ^= this._pieceKey(i);
        }
      }
      hash ^= this._epKey();
      hash ^= this._castlingKey();
      if (this._turn === "b") {
        hash ^= SIDE_KEY;
      }
      return hash;
    }
    /*
     * Called when the initial board setup is changed with put() or remove().
     * modifies the SetUp and FEN properties of the header object. If the FEN
     * is equal to the default position, the SetUp and FEN are deleted the setup
     * is only updated if history.length is zero, ie moves haven't been made.
     */
    _updateSetup(fen) {
      if (this._history.length > 0)
        return;
      if (fen !== DEFAULT_POSITION) {
        this._header["SetUp"] = "1";
        this._header["FEN"] = fen;
      } else {
        this._header["SetUp"] = null;
        this._header["FEN"] = null;
      }
    }
    reset() {
      this.load(DEFAULT_POSITION);
    }
    get(square) {
      return this._board[Ox88[square]];
    }
    findPiece(piece) {
      const squares = [];
      for (let i = Ox88.a8; i <= Ox88.h1; i++) {
        if (i & 136) {
          i += 7;
          continue;
        }
        if (!this._board[i] || this._board[i]?.color !== piece.color) {
          continue;
        }
        if (this._board[i].color === piece.color && this._board[i].type === piece.type) {
          squares.push(algebraic(i));
        }
      }
      return squares;
    }
    put({ type, color }, square) {
      if (this._put({ type, color }, square)) {
        this._updateCastlingRights();
        this._updateEnPassantSquare();
        this._updateSetup(this.fen());
        return true;
      }
      return false;
    }
    _set(sq, piece) {
      this._hash ^= this._pieceKey(sq);
      this._board[sq] = piece;
      this._hash ^= this._pieceKey(sq);
    }
    _put({ type, color }, square) {
      if (SYMBOLS.indexOf(type.toLowerCase()) === -1) {
        return false;
      }
      if (!(square in Ox88)) {
        return false;
      }
      const sq = Ox88[square];
      if (type == KING && !(this._kings[color] == EMPTY || this._kings[color] == sq)) {
        return false;
      }
      const currentPieceOnSquare = this._board[sq];
      if (currentPieceOnSquare && currentPieceOnSquare.type === KING) {
        this._kings[currentPieceOnSquare.color] = EMPTY;
      }
      this._set(sq, { type, color });
      if (type === KING) {
        this._kings[color] = sq;
      }
      return true;
    }
    _clear(sq) {
      this._hash ^= this._pieceKey(sq);
      delete this._board[sq];
    }
    remove(square) {
      const piece = this.get(square);
      this._clear(Ox88[square]);
      if (piece && piece.type === KING) {
        this._kings[piece.color] = EMPTY;
      }
      this._updateCastlingRights();
      this._updateEnPassantSquare();
      this._updateSetup(this.fen());
      return piece;
    }
    _updateCastlingRights() {
      this._hash ^= this._castlingKey();
      const whiteKingInPlace = this._board[Ox88.e1]?.type === KING && this._board[Ox88.e1]?.color === WHITE;
      const blackKingInPlace = this._board[Ox88.e8]?.type === KING && this._board[Ox88.e8]?.color === BLACK;
      if (!whiteKingInPlace || this._board[Ox88.a1]?.type !== ROOK || this._board[Ox88.a1]?.color !== WHITE) {
        this._castling.w &= -65;
      }
      if (!whiteKingInPlace || this._board[Ox88.h1]?.type !== ROOK || this._board[Ox88.h1]?.color !== WHITE) {
        this._castling.w &= -33;
      }
      if (!blackKingInPlace || this._board[Ox88.a8]?.type !== ROOK || this._board[Ox88.a8]?.color !== BLACK) {
        this._castling.b &= -65;
      }
      if (!blackKingInPlace || this._board[Ox88.h8]?.type !== ROOK || this._board[Ox88.h8]?.color !== BLACK) {
        this._castling.b &= -33;
      }
      this._hash ^= this._castlingKey();
    }
    _updateEnPassantSquare() {
      if (this._epSquare === EMPTY) {
        return;
      }
      const startSquare = this._epSquare + (this._turn === WHITE ? -16 : 16);
      const currentSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);
      const attackers = [currentSquare + 1, currentSquare - 1];
      if (this._board[startSquare] !== null || this._board[this._epSquare] !== null || this._board[currentSquare]?.color !== swapColor(this._turn) || this._board[currentSquare]?.type !== PAWN) {
        this._hash ^= this._epKey();
        this._epSquare = EMPTY;
        return;
      }
      const canCapture = (square) => !(square & 136) && this._board[square]?.color === this._turn && this._board[square]?.type === PAWN;
      if (!attackers.some(canCapture)) {
        this._hash ^= this._epKey();
        this._epSquare = EMPTY;
      }
    }
    _attacked(color, square, verbose) {
      const attackers = [];
      for (let i = Ox88.a8; i <= Ox88.h1; i++) {
        if (i & 136) {
          i += 7;
          continue;
        }
        if (this._board[i] === void 0 || this._board[i].color !== color) {
          continue;
        }
        const piece = this._board[i];
        const difference = i - square;
        if (difference === 0) {
          continue;
        }
        const index = difference + 119;
        if (ATTACKS[index] & PIECE_MASKS[piece.type]) {
          if (piece.type === PAWN) {
            if (difference > 0 && piece.color === WHITE || difference <= 0 && piece.color === BLACK) {
              if (!verbose) {
                return true;
              } else {
                attackers.push(algebraic(i));
              }
            }
            continue;
          }
          if (piece.type === "n" || piece.type === "k") {
            if (!verbose) {
              return true;
            } else {
              attackers.push(algebraic(i));
              continue;
            }
          }
          const offset = RAYS[index];
          let j = i + offset;
          let blocked = false;
          while (j !== square) {
            if (this._board[j] != null) {
              blocked = true;
              break;
            }
            j += offset;
          }
          if (!blocked) {
            if (!verbose) {
              return true;
            } else {
              attackers.push(algebraic(i));
              continue;
            }
          }
        }
      }
      if (verbose) {
        return attackers;
      } else {
        return false;
      }
    }
    attackers(square, attackedBy) {
      if (!attackedBy) {
        return this._attacked(this._turn, Ox88[square], true);
      } else {
        return this._attacked(attackedBy, Ox88[square], true);
      }
    }
    _isKingAttacked(color) {
      const square = this._kings[color];
      return square === -1 ? false : this._attacked(swapColor(color), square);
    }
    hash() {
      return this._hash.toString(16);
    }
    isAttacked(square, attackedBy) {
      return this._attacked(attackedBy, Ox88[square]);
    }
    isCheck() {
      return this._isKingAttacked(this._turn);
    }
    inCheck() {
      return this.isCheck();
    }
    isCheckmate() {
      return this.isCheck() && this._moves().length === 0;
    }
    isStalemate() {
      return !this.isCheck() && this._moves().length === 0;
    }
    isInsufficientMaterial() {
      const pieces = {
        b: 0,
        n: 0,
        r: 0,
        q: 0,
        k: 0,
        p: 0
      };
      const bishops = [];
      let numPieces = 0;
      let squareColor = 0;
      for (let i = Ox88.a8; i <= Ox88.h1; i++) {
        squareColor = (squareColor + 1) % 2;
        if (i & 136) {
          i += 7;
          continue;
        }
        const piece = this._board[i];
        if (piece) {
          pieces[piece.type] = piece.type in pieces ? pieces[piece.type] + 1 : 1;
          if (piece.type === BISHOP) {
            bishops.push(squareColor);
          }
          numPieces++;
        }
      }
      if (numPieces === 2) {
        return true;
      } else if (
        // k vs. kn .... or .... k vs. kb
        numPieces === 3 && (pieces[BISHOP] === 1 || pieces[KNIGHT] === 1)
      ) {
        return true;
      } else if (numPieces === pieces[BISHOP] + 2) {
        let sum = 0;
        const len = bishops.length;
        for (let i = 0; i < len; i++) {
          sum += bishops[i];
        }
        if (sum === 0 || sum === len) {
          return true;
        }
      }
      return false;
    }
    isThreefoldRepetition() {
      return this._getPositionCount(this._hash) >= 3;
    }
    isDrawByFiftyMoves() {
      return this._halfMoves >= 100;
    }
    isDraw() {
      return this.isDrawByFiftyMoves() || this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition();
    }
    isGameOver() {
      return this.isCheckmate() || this.isDraw();
    }
    moves({ verbose = false, square = void 0, piece = void 0 } = {}) {
      const moves = this._moves({ square, piece });
      if (verbose) {
        return moves.map((move) => new Move(this, move));
      } else {
        return moves.map((move) => this._moveToSan(move, moves));
      }
    }
    _moves({ legal = true, piece = void 0, square = void 0 } = {}) {
      const forSquare = square ? square.toLowerCase() : void 0;
      const forPiece = piece?.toLowerCase();
      const moves = [];
      const us = this._turn;
      const them = swapColor(us);
      let firstSquare = Ox88.a8;
      let lastSquare = Ox88.h1;
      let singleSquare = false;
      if (forSquare) {
        if (!(forSquare in Ox88)) {
          return [];
        } else {
          firstSquare = lastSquare = Ox88[forSquare];
          singleSquare = true;
        }
      }
      for (let from = firstSquare; from <= lastSquare; from++) {
        if (from & 136) {
          from += 7;
          continue;
        }
        if (!this._board[from] || this._board[from].color === them) {
          continue;
        }
        const { type } = this._board[from];
        let to;
        if (type === PAWN) {
          if (forPiece && forPiece !== type)
            continue;
          to = from + PAWN_OFFSETS[us][0];
          if (!this._board[to]) {
            addMove(moves, us, from, to, PAWN);
            to = from + PAWN_OFFSETS[us][1];
            if (SECOND_RANK[us] === rank(from) && !this._board[to]) {
              addMove(moves, us, from, to, PAWN, void 0, BITS.BIG_PAWN);
            }
          }
          for (let j = 2; j < 4; j++) {
            to = from + PAWN_OFFSETS[us][j];
            if (to & 136)
              continue;
            if (this._board[to]?.color === them) {
              addMove(moves, us, from, to, PAWN, this._board[to].type, BITS.CAPTURE);
            } else if (to === this._epSquare) {
              addMove(moves, us, from, to, PAWN, PAWN, BITS.EP_CAPTURE);
            }
          }
        } else {
          if (forPiece && forPiece !== type)
            continue;
          for (let j = 0, len = PIECE_OFFSETS[type].length; j < len; j++) {
            const offset = PIECE_OFFSETS[type][j];
            to = from;
            while (true) {
              to += offset;
              if (to & 136)
                break;
              if (!this._board[to]) {
                addMove(moves, us, from, to, type);
              } else {
                if (this._board[to].color === us)
                  break;
                addMove(moves, us, from, to, type, this._board[to].type, BITS.CAPTURE);
                break;
              }
              if (type === KNIGHT || type === KING)
                break;
            }
          }
        }
      }
      if (forPiece === void 0 || forPiece === KING) {
        if (!singleSquare || lastSquare === this._kings[us]) {
          if (this._castling[us] & BITS.KSIDE_CASTLE) {
            const castlingFrom = this._kings[us];
            const castlingTo = castlingFrom + 2;
            if (!this._board[castlingFrom + 1] && !this._board[castlingTo] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom + 1) && !this._attacked(them, castlingTo)) {
              addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.KSIDE_CASTLE);
            }
          }
          if (this._castling[us] & BITS.QSIDE_CASTLE) {
            const castlingFrom = this._kings[us];
            const castlingTo = castlingFrom - 2;
            if (!this._board[castlingFrom - 1] && !this._board[castlingFrom - 2] && !this._board[castlingFrom - 3] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom - 1) && !this._attacked(them, castlingTo)) {
              addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.QSIDE_CASTLE);
            }
          }
        }
      }
      if (!legal || this._kings[us] === -1) {
        return moves;
      }
      const legalMoves = [];
      for (let i = 0, len = moves.length; i < len; i++) {
        this._makeMove(moves[i]);
        if (!this._isKingAttacked(us)) {
          legalMoves.push(moves[i]);
        }
        this._undoMove();
      }
      return legalMoves;
    }
    move(move, { strict = false } = {}) {
      let moveObj = null;
      if (typeof move === "string") {
        moveObj = this._moveFromSan(move, strict);
      } else if (move === null) {
        moveObj = this._moveFromSan(SAN_NULLMOVE, strict);
      } else if (typeof move === "object") {
        const moves = this._moves();
        for (let i = 0, len = moves.length; i < len; i++) {
          if (move.from === algebraic(moves[i].from) && move.to === algebraic(moves[i].to) && (!("promotion" in moves[i]) || move.promotion === moves[i].promotion)) {
            moveObj = moves[i];
            break;
          }
        }
      }
      if (!moveObj) {
        if (typeof move === "string") {
          throw new Error(`Invalid move: ${move}`);
        } else {
          throw new Error(`Invalid move: ${JSON.stringify(move)}`);
        }
      }
      if (this.isCheck() && moveObj.flags & BITS.NULL_MOVE) {
        throw new Error("Null move not allowed when in check");
      }
      const prettyMove = new Move(this, moveObj);
      this._makeMove(moveObj);
      this._incPositionCount();
      return prettyMove;
    }
    _push(move) {
      this._history.push({
        move,
        kings: { b: this._kings.b, w: this._kings.w },
        turn: this._turn,
        castling: { b: this._castling.b, w: this._castling.w },
        epSquare: this._epSquare,
        halfMoves: this._halfMoves,
        moveNumber: this._moveNumber
      });
    }
    _movePiece(from, to) {
      this._hash ^= this._pieceKey(from);
      this._board[to] = this._board[from];
      delete this._board[from];
      this._hash ^= this._pieceKey(to);
    }
    _makeMove(move) {
      const us = this._turn;
      const them = swapColor(us);
      this._push(move);
      if (move.flags & BITS.NULL_MOVE) {
        if (us === BLACK) {
          this._moveNumber++;
        }
        this._halfMoves++;
        this._turn = them;
        this._epSquare = EMPTY;
        return;
      }
      this._hash ^= this._epKey();
      this._hash ^= this._castlingKey();
      if (move.captured) {
        this._hash ^= this._pieceKey(move.to);
      }
      this._movePiece(move.from, move.to);
      if (move.flags & BITS.EP_CAPTURE) {
        if (this._turn === BLACK) {
          this._clear(move.to - 16);
        } else {
          this._clear(move.to + 16);
        }
      }
      if (move.promotion) {
        this._clear(move.to);
        this._set(move.to, { type: move.promotion, color: us });
      }
      if (this._board[move.to].type === KING) {
        this._kings[us] = move.to;
        if (move.flags & BITS.KSIDE_CASTLE) {
          const castlingTo = move.to - 1;
          const castlingFrom = move.to + 1;
          this._movePiece(castlingFrom, castlingTo);
        } else if (move.flags & BITS.QSIDE_CASTLE) {
          const castlingTo = move.to + 1;
          const castlingFrom = move.to - 2;
          this._movePiece(castlingFrom, castlingTo);
        }
        this._castling[us] = 0;
      }
      if (this._castling[us]) {
        for (let i = 0, len = ROOKS[us].length; i < len; i++) {
          if (move.from === ROOKS[us][i].square && this._castling[us] & ROOKS[us][i].flag) {
            this._castling[us] ^= ROOKS[us][i].flag;
            break;
          }
        }
      }
      if (this._castling[them]) {
        for (let i = 0, len = ROOKS[them].length; i < len; i++) {
          if (move.to === ROOKS[them][i].square && this._castling[them] & ROOKS[them][i].flag) {
            this._castling[them] ^= ROOKS[them][i].flag;
            break;
          }
        }
      }
      this._hash ^= this._castlingKey();
      if (move.flags & BITS.BIG_PAWN) {
        let epSquare;
        if (us === BLACK) {
          epSquare = move.to - 16;
        } else {
          epSquare = move.to + 16;
        }
        if (!(move.to - 1 & 136) && this._board[move.to - 1]?.type === PAWN && this._board[move.to - 1]?.color === them || !(move.to + 1 & 136) && this._board[move.to + 1]?.type === PAWN && this._board[move.to + 1]?.color === them) {
          this._epSquare = epSquare;
          this._hash ^= this._epKey();
        } else {
          this._epSquare = EMPTY;
        }
      } else {
        this._epSquare = EMPTY;
      }
      if (move.piece === PAWN) {
        this._halfMoves = 0;
      } else if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
        this._halfMoves = 0;
      } else {
        this._halfMoves++;
      }
      if (us === BLACK) {
        this._moveNumber++;
      }
      this._turn = them;
      this._hash ^= SIDE_KEY;
    }
    undo() {
      const hash = this._hash;
      const move = this._undoMove();
      if (move) {
        const prettyMove = new Move(this, move);
        this._decPositionCount(hash);
        return prettyMove;
      }
      return null;
    }
    _undoMove() {
      const old = this._history.pop();
      if (old === void 0) {
        return null;
      }
      this._hash ^= this._epKey();
      this._hash ^= this._castlingKey();
      const move = old.move;
      this._kings = old.kings;
      this._turn = old.turn;
      this._castling = old.castling;
      this._epSquare = old.epSquare;
      this._halfMoves = old.halfMoves;
      this._moveNumber = old.moveNumber;
      this._hash ^= this._epKey();
      this._hash ^= this._castlingKey();
      this._hash ^= SIDE_KEY;
      const us = this._turn;
      const them = swapColor(us);
      if (move.flags & BITS.NULL_MOVE) {
        return move;
      }
      this._movePiece(move.to, move.from);
      if (move.piece) {
        this._clear(move.from);
        this._set(move.from, { type: move.piece, color: us });
      }
      if (move.captured) {
        if (move.flags & BITS.EP_CAPTURE) {
          let index;
          if (us === BLACK) {
            index = move.to - 16;
          } else {
            index = move.to + 16;
          }
          this._set(index, { type: PAWN, color: them });
        } else {
          this._set(move.to, { type: move.captured, color: them });
        }
      }
      if (move.flags & (BITS.KSIDE_CASTLE | BITS.QSIDE_CASTLE)) {
        let castlingTo, castlingFrom;
        if (move.flags & BITS.KSIDE_CASTLE) {
          castlingTo = move.to + 1;
          castlingFrom = move.to - 1;
        } else {
          castlingTo = move.to - 2;
          castlingFrom = move.to + 1;
        }
        this._movePiece(castlingFrom, castlingTo);
      }
      return move;
    }
    pgn({ newline = "\n", maxWidth = 0 } = {}) {
      const result = [];
      let headerExists = false;
      for (const i in this._header) {
        const headerTag = this._header[i];
        if (headerTag)
          result.push(`[${i} "${this._header[i]}"]` + newline);
        headerExists = true;
      }
      if (headerExists && this._history.length) {
        result.push(newline);
      }
      const appendComment = (moveString2) => {
        const comment = this._comments[this.fen()];
        if (typeof comment !== "undefined") {
          const delimiter = moveString2.length > 0 ? " " : "";
          moveString2 = `${moveString2}${delimiter}{${comment}}`;
        }
        return moveString2;
      };
      const reversedHistory = [];
      while (this._history.length > 0) {
        reversedHistory.push(this._undoMove());
      }
      const moves = [];
      let moveString = "";
      if (reversedHistory.length === 0) {
        moves.push(appendComment(""));
      }
      while (reversedHistory.length > 0) {
        moveString = appendComment(moveString);
        const move = reversedHistory.pop();
        if (!move) {
          break;
        }
        if (!this._history.length && move.color === "b") {
          const prefix = `${this._moveNumber}. ...`;
          moveString = moveString ? `${moveString} ${prefix}` : prefix;
        } else if (move.color === "w") {
          if (moveString.length) {
            moves.push(moveString);
          }
          moveString = this._moveNumber + ".";
        }
        moveString = moveString + " " + this._moveToSan(move, this._moves({ legal: true }));
        this._makeMove(move);
      }
      if (moveString.length) {
        moves.push(appendComment(moveString));
      }
      moves.push(this._header.Result || "*");
      if (maxWidth === 0) {
        return result.join("") + moves.join(" ");
      }
      const strip = function() {
        if (result.length > 0 && result[result.length - 1] === " ") {
          result.pop();
          return true;
        }
        return false;
      };
      const wrapComment = function(width, move) {
        for (const token of move.split(" ")) {
          if (!token) {
            continue;
          }
          if (width + token.length > maxWidth) {
            while (strip()) {
              width--;
            }
            result.push(newline);
            width = 0;
          }
          result.push(token);
          width += token.length;
          result.push(" ");
          width++;
        }
        if (strip()) {
          width--;
        }
        return width;
      };
      let currentWidth = 0;
      for (let i = 0; i < moves.length; i++) {
        if (currentWidth + moves[i].length > maxWidth) {
          if (moves[i].includes("{")) {
            currentWidth = wrapComment(currentWidth, moves[i]);
            continue;
          }
        }
        if (currentWidth + moves[i].length > maxWidth && i !== 0) {
          if (result[result.length - 1] === " ") {
            result.pop();
          }
          result.push(newline);
          currentWidth = 0;
        } else if (i !== 0) {
          result.push(" ");
          currentWidth++;
        }
        result.push(moves[i]);
        currentWidth += moves[i].length;
      }
      return result.join("");
    }
    /**
     * @deprecated Use `setHeader` and `getHeaders` instead. This method will return null header tags (which is not what you want)
     */
    header(...args) {
      for (let i = 0; i < args.length; i += 2) {
        if (typeof args[i] === "string" && typeof args[i + 1] === "string") {
          this._header[args[i]] = args[i + 1];
        }
      }
      return this._header;
    }
    // TODO: value validation per spec
    setHeader(key, value) {
      this._header[key] = value ?? SEVEN_TAG_ROSTER[key] ?? null;
      return this.getHeaders();
    }
    removeHeader(key) {
      if (key in this._header) {
        this._header[key] = SEVEN_TAG_ROSTER[key] || null;
        return true;
      }
      return false;
    }
    // return only non-null headers (omit placemarker nulls)
    getHeaders() {
      const nonNullHeaders = {};
      for (const [key, value] of Object.entries(this._header)) {
        if (value !== null) {
          nonNullHeaders[key] = value;
        }
      }
      return nonNullHeaders;
    }
    loadPgn(pgn2, { strict = false, newlineChar = "\r?\n" } = {}) {
      if (newlineChar !== "\r?\n") {
        pgn2 = pgn2.replace(new RegExp(newlineChar, "g"), "\n");
      }
      const parsedPgn = peg$parse(pgn2);
      this.reset();
      const headers = parsedPgn.headers;
      let fen = "";
      for (const key in headers) {
        if (key.toLowerCase() === "fen") {
          fen = headers[key];
        }
        this.header(key, headers[key]);
      }
      if (!strict) {
        if (fen) {
          this.load(fen, { preserveHeaders: true });
        }
      } else {
        if (headers["SetUp"] === "1") {
          if (!("FEN" in headers)) {
            throw new Error("Invalid PGN: FEN tag must be supplied with SetUp tag");
          }
          this.load(headers["FEN"], { preserveHeaders: true });
        }
      }
      let node2 = parsedPgn.root;
      while (node2) {
        if (node2.move) {
          const move = this._moveFromSan(node2.move, strict);
          if (move == null) {
            throw new Error(`Invalid move in PGN: ${node2.move}`);
          } else {
            this._makeMove(move);
            this._incPositionCount();
          }
        }
        if (node2.comment !== void 0) {
          this._comments[this.fen()] = node2.comment;
        }
        node2 = node2.variations[0];
      }
      const result = parsedPgn.result;
      if (result && Object.keys(this._header).length && this._header["Result"] !== result) {
        this.setHeader("Result", result);
      }
    }
    /*
     * Convert a move from 0x88 coordinates to Standard Algebraic Notation
     * (SAN)
     *
     * @param {boolean} strict Use the strict SAN parser. It will throw errors
     * on overly disambiguated moves (see below):
     *
     * r1bqkbnr/ppp2ppp/2n5/1B1pP3/4P3/8/PPPP2PP/RNBQK1NR b KQkq - 2 4
     * 4. ... Nge7 is overly disambiguated because the knight on c6 is pinned
     * 4. ... Ne7 is technically the valid SAN
     */
    _moveToSan(move, moves) {
      let output = "";
      if (move.flags & BITS.KSIDE_CASTLE) {
        output = "O-O";
      } else if (move.flags & BITS.QSIDE_CASTLE) {
        output = "O-O-O";
      } else if (move.flags & BITS.NULL_MOVE) {
        return SAN_NULLMOVE;
      } else {
        if (move.piece !== PAWN) {
          const disambiguator = getDisambiguator(move, moves);
          output += move.piece.toUpperCase() + disambiguator;
        }
        if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
          if (move.piece === PAWN) {
            output += algebraic(move.from)[0];
          }
          output += "x";
        }
        output += algebraic(move.to);
        if (move.promotion) {
          output += "=" + move.promotion.toUpperCase();
        }
      }
      this._makeMove(move);
      if (this.isCheck()) {
        if (this.isCheckmate()) {
          output += "#";
        } else {
          output += "+";
        }
      }
      this._undoMove();
      return output;
    }
    // convert a move from Standard Algebraic Notation (SAN) to 0x88 coordinates
    _moveFromSan(move, strict = false) {
      let cleanMove = strippedSan(move);
      if (!strict) {
        if (cleanMove === "0-0") {
          cleanMove = "O-O";
        } else if (cleanMove === "0-0-0") {
          cleanMove = "O-O-O";
        }
      }
      if (cleanMove == SAN_NULLMOVE) {
        const res = {
          color: this._turn,
          from: 0,
          to: 0,
          piece: "k",
          flags: BITS.NULL_MOVE
        };
        return res;
      }
      let pieceType = inferPieceType(cleanMove);
      let moves = this._moves({ legal: true, piece: pieceType });
      for (let i = 0, len = moves.length; i < len; i++) {
        if (cleanMove === strippedSan(this._moveToSan(moves[i], moves))) {
          return moves[i];
        }
      }
      if (strict) {
        return null;
      }
      let piece = void 0;
      let matches = void 0;
      let from = void 0;
      let to = void 0;
      let promotion = void 0;
      let overlyDisambiguated = false;
      matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h][1-8])x?-?([a-h][1-8])([qrbnQRBN])?/);
      if (matches) {
        piece = matches[1];
        from = matches[2];
        to = matches[3];
        promotion = matches[4];
        if (from.length == 1) {
          overlyDisambiguated = true;
        }
      } else {
        matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h]?[1-8]?)x?-?([a-h][1-8])([qrbnQRBN])?/);
        if (matches) {
          piece = matches[1];
          from = matches[2];
          to = matches[3];
          promotion = matches[4];
          if (from.length == 1) {
            overlyDisambiguated = true;
          }
        }
      }
      pieceType = inferPieceType(cleanMove);
      moves = this._moves({
        legal: true,
        piece: piece ? piece : pieceType
      });
      if (!to) {
        return null;
      }
      for (let i = 0, len = moves.length; i < len; i++) {
        if (!from) {
          if (cleanMove === strippedSan(this._moveToSan(moves[i], moves)).replace("x", "")) {
            return moves[i];
          }
        } else if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[from] == moves[i].from && Ox88[to] == moves[i].to && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {
          return moves[i];
        } else if (overlyDisambiguated) {
          const square = algebraic(moves[i].from);
          if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[to] == moves[i].to && (from == square[0] || from == square[1]) && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {
            return moves[i];
          }
        }
      }
      return null;
    }
    ascii() {
      let s = "   +------------------------+\n";
      for (let i = Ox88.a8; i <= Ox88.h1; i++) {
        if (file(i) === 0) {
          s += " " + "87654321"[rank(i)] + " |";
        }
        if (this._board[i]) {
          const piece = this._board[i].type;
          const color = this._board[i].color;
          const symbol = color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
          s += " " + symbol + " ";
        } else {
          s += " . ";
        }
        if (i + 1 & 136) {
          s += "|\n";
          i += 8;
        }
      }
      s += "   +------------------------+\n";
      s += "     a  b  c  d  e  f  g  h";
      return s;
    }
    perft(depth) {
      const moves = this._moves({ legal: false });
      let nodes = 0;
      const color = this._turn;
      for (let i = 0, len = moves.length; i < len; i++) {
        this._makeMove(moves[i]);
        if (!this._isKingAttacked(color)) {
          if (depth - 1 > 0) {
            nodes += this.perft(depth - 1);
          } else {
            nodes++;
          }
        }
        this._undoMove();
      }
      return nodes;
    }
    setTurn(color) {
      if (this._turn == color) {
        return false;
      }
      this.move("--");
      return true;
    }
    turn() {
      return this._turn;
    }
    board() {
      const output = [];
      let row = [];
      for (let i = Ox88.a8; i <= Ox88.h1; i++) {
        if (this._board[i] == null) {
          row.push(null);
        } else {
          row.push({
            square: algebraic(i),
            type: this._board[i].type,
            color: this._board[i].color
          });
        }
        if (i + 1 & 136) {
          output.push(row);
          row = [];
          i += 8;
        }
      }
      return output;
    }
    squareColor(square) {
      if (square in Ox88) {
        const sq = Ox88[square];
        return (rank(sq) + file(sq)) % 2 === 0 ? "light" : "dark";
      }
      return null;
    }
    history({ verbose = false } = {}) {
      const reversedHistory = [];
      const moveHistory = [];
      while (this._history.length > 0) {
        reversedHistory.push(this._undoMove());
      }
      while (true) {
        const move = reversedHistory.pop();
        if (!move) {
          break;
        }
        if (verbose) {
          moveHistory.push(new Move(this, move));
        } else {
          moveHistory.push(this._moveToSan(move, this._moves()));
        }
        this._makeMove(move);
      }
      return moveHistory;
    }
    /*
     * Keeps track of position occurrence counts for the purpose of repetition
     * checking. Old positions are removed from the map if their counts are reduced to 0.
     */
    _getPositionCount(hash) {
      return this._positionCount.get(hash) ?? 0;
    }
    _incPositionCount() {
      this._positionCount.set(this._hash, (this._positionCount.get(this._hash) ?? 0) + 1);
    }
    _decPositionCount(hash) {
      const currentCount = this._positionCount.get(hash) ?? 0;
      if (currentCount === 1) {
        this._positionCount.delete(hash);
      } else {
        this._positionCount.set(hash, currentCount - 1);
      }
    }
    _pruneComments() {
      const reversedHistory = [];
      const currentComments = {};
      const copyComment = (fen) => {
        if (fen in this._comments) {
          currentComments[fen] = this._comments[fen];
        }
      };
      while (this._history.length > 0) {
        reversedHistory.push(this._undoMove());
      }
      copyComment(this.fen());
      while (true) {
        const move = reversedHistory.pop();
        if (!move) {
          break;
        }
        this._makeMove(move);
        copyComment(this.fen());
      }
      this._comments = currentComments;
    }
    getComment() {
      return this._comments[this.fen()];
    }
    setComment(comment) {
      this._comments[this.fen()] = comment.replace("{", "[").replace("}", "]");
    }
    /**
     * @deprecated Renamed to `removeComment` for consistency
     */
    deleteComment() {
      return this.removeComment();
    }
    removeComment() {
      const comment = this._comments[this.fen()];
      delete this._comments[this.fen()];
      return comment;
    }
    getComments() {
      this._pruneComments();
      return Object.keys(this._comments).map((fen) => {
        return { fen, comment: this._comments[fen] };
      });
    }
    /**
     * @deprecated Renamed to `removeComments` for consistency
     */
    deleteComments() {
      return this.removeComments();
    }
    removeComments() {
      this._pruneComments();
      return Object.keys(this._comments).map((fen) => {
        const comment = this._comments[fen];
        delete this._comments[fen];
        return { fen, comment };
      });
    }
    setCastlingRights(color, rights) {
      for (const side of [KING, QUEEN]) {
        if (rights[side] !== void 0) {
          if (rights[side]) {
            this._castling[color] |= SIDES[side];
          } else {
            this._castling[color] &= ~SIDES[side];
          }
        }
      }
      this._updateCastlingRights();
      const result = this.getCastlingRights(color);
      return (rights[KING] === void 0 || rights[KING] === result[KING]) && (rights[QUEEN] === void 0 || rights[QUEEN] === result[QUEEN]);
    }
    getCastlingRights(color) {
      return {
        [KING]: (this._castling[color] & SIDES[KING]) !== 0,
        [QUEEN]: (this._castling[color] & SIDES[QUEEN]) !== 0
      };
    }
    moveNumber() {
      return this._moveNumber;
    }
  };

  // src/content.js
  var DEFAULT_SETTINGS = { arrowsEnabled: true, depth: 11 };
  var PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
  var FILES = "abcdefgh";
  var START_GAME = new Chess();
  var START_SIGNATURE = chessSignature(START_GAME);
  var settings = { ...DEFAULT_SETTINGS };
  var boardElement = null;
  var overlayHost = null;
  var overlaySvg = null;
  var trackedGame = new Chess();
  var trackerKnown = false;
  var currentRequestId = null;
  var currentPracticeRequestId = null;
  var pendingSacrificeCheck = null;
  var practiceModeActive = false;
  var observedPathname = location.pathname;
  var state = {
    boardDetected: false,
    gameDetected: false,
    hintsAllowed: true,
    url: location.href,
    turn: "w",
    playerColor: "w",
    moveNumber: 1,
    phase: "Waiting for a board",
    fen: new Chess().fen(),
    pieces: {},
    bestMove: null,
    pv: [],
    scoreType: null,
    score: null,
    depth: 0,
    engineStatus: "idle",
    arrowsEnabled: DEFAULT_SETTINGS.arrowsEnabled,
    lastMove: null,
    brilliant: { status: "waiting" },
    practiceResult: null
  };
  function chessSignature(game) {
    const pieces = {};
    const rows = game.board();
    rows.forEach((row, rowIndex) => {
      row.forEach((piece, fileIndex) => {
        if (!piece) return;
        const rank2 = 8 - rowIndex;
        const square = `${FILES[fileIndex]}${rank2}`;
        pieces[square] = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
      });
    });
    return positionSignature(pieces);
  }
  function positionSignature(pieces) {
    return Object.entries(pieces).sort(([a], [b]) => squareIndex(a) - squareIndex(b)).map(([square, piece]) => `${square}:${piece}`).join("|");
  }
  function squareIndex(square) {
    if (!square || square.length !== 2) return 0;
    return (Number(square[1]) - 1) * 8 + FILES.indexOf(square[0]);
  }
  function parsePieceToken(node2) {
    const dataPiece = node2.getAttribute?.("data-piece") || "";
    const tokens = [dataPiece, ...node2.classList ? Array.from(node2.classList) : []];
    for (const raw of tokens) {
      const token = String(raw).toLowerCase().replace(/[^a-z]/g, "");
      const match = token.match(/([wb])([pnbrqk])$/);
      if (match) {
        return match[1] === "w" ? match[2].toUpperCase() : match[2];
      }
    }
    const allClasses = `${dataPiece} ${node2.className?.baseVal || node2.className || ""}`.toLowerCase();
    const color = /\bwhite\b|\bw-/.test(allClasses) ? "w" : /\bblack\b|\bb-/.test(allClasses) ? "b" : null;
    const type = Object.entries({ pawn: "p", knight: "n", bishop: "b", rook: "r", queen: "q", king: "k" }).find(([name]) => new RegExp(`\\b${name}\\b`).test(allClasses))?.[1];
    if (color && type) return color === "w" ? type.toUpperCase() : type;
    return null;
  }
  function deepQueryAll(root, selector) {
    if (!root?.querySelectorAll) return [];
    const found = new Set(root.querySelectorAll(selector));
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot) {
        for (const match of deepQueryAll(element.shadowRoot, selector)) found.add(match);
      }
    }
    return Array.from(found);
  }
  function composedParent(element) {
    return element?.parentElement || element?.getRootNode?.().host || null;
  }
  function chessboardLayout(element) {
    let current = element;
    while (current) {
      const layout = current.closest?.("#board-layout-chessboard, .board-layout-chessboard");
      if (layout) return layout;
      current = current.getRootNode?.().host || null;
    }
    return null;
  }
  function squareFromNode(node2, board) {
    const classes = node2.classList ? Array.from(node2.classList) : [];
    const squareClass = classes.find((name) => /^square-[1-8][1-8]$/.test(name));
    if (squareClass) {
      const code = squareClass.slice(-2);
      return `${FILES[Number(code[0]) - 1]}${code[1]}`;
    }
    const dataSquare = node2.getAttribute?.("data-square") || node2.getAttribute?.("data-coord");
    if (/^[a-h][1-8]$/.test(dataSquare || "")) return dataSquare;
    const rect = node2.getBoundingClientRect?.();
    const boardRect = board?.getBoundingClientRect?.();
    if (!rect || !boardRect || boardRect.width < 80 || boardRect.height < 80) return null;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const fileIndex = Math.floor((centerX - boardRect.left) / boardRect.width * 8);
    const rowIndex = Math.floor((centerY - boardRect.top) / boardRect.height * 8);
    if (fileIndex < 0 || fileIndex > 7 || rowIndex < 0 || rowIndex > 7) return null;
    const flipped = isFlipped(board);
    const file2 = flipped ? 7 - fileIndex : fileIndex;
    const rank2 = flipped ? rowIndex + 1 : 8 - rowIndex;
    return `${FILES[file2]}${rank2}`;
  }
  var PIECE_SELECTOR = ".piece, [data-piece], [class*='piece']";
  var BOARD_SELECTOR = "wc-chess-board, chess-board, cg-board, #board, #board-layout-pieces, #board-layout-chessboard, .board, [data-board], [class*='chessboard']";
  function visibleSquare(element) {
    if (!element?.getBoundingClientRect) return false;
    const rect = element.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return false;
    for (let current = element; current; current = composedParent(current)) {
      const style = getComputedStyle(current);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity !== "" && Number(style.opacity) === 0) return false;
    }
    return true;
  }
  function firstDeepMatch(root, selector) {
    return deepQueryAll(root, selector)[0] || null;
  }
  function boardSurfaceFor(element, layout) {
    const scope = layout || element;
    const board = element.id === "board" ? element : firstDeepMatch(scope, "#board");
    const pieceLayer = element.id === "board-layout-pieces" ? element : firstDeepMatch(scope, "#board-layout-pieces");
    const chessboard = element.matches?.("wc-chess-board, chess-board, cg-board") ? element : firstDeepMatch(scope, "wc-chess-board, chess-board, cg-board");
    const candidates = Array.from(new Set([board, chessboard, pieceLayer, element].filter(Boolean)));
    const scored = candidates.map((candidate) => {
      const rect = candidate.getBoundingClientRect();
      const fit = Math.abs(rect.width - rect.height) / Math.max(rect.width, rect.height, 1);
      const visible = visibleSquare(candidate);
      const id = candidate.id || "";
      const semantic = id === "board" ? 500 : id === "board-layout-pieces" ? 450 : /^(wc-chess-board|chess-board|cg-board)$/i.test(candidate.localName || "") ? 450 : 0;
      const shape = fit < 0.08 ? 200 : fit < 0.2 ? 100 : 0;
      return { candidate, visible, score: (visible ? 1e3 : 0) + semantic + shape + Math.min(rect.width * rect.height / 1e4, 100) };
    }).filter((item) => item.visible).sort((a, b) => b.score - a.score);
    return scored[0]?.candidate || null;
  }
  function readBoardPieces(board, searchRoot = board) {
    const layout = chessboardLayout(board) || chessboardLayout(searchRoot);
    const roots = /* @__PURE__ */ new Set([board, searchRoot, layout]);
    const nodes = /* @__PURE__ */ new Set();
    for (const root of roots) {
      if (!root) continue;
      for (const node2 of deepQueryAll(root, PIECE_SELECTOR)) nodes.add(node2);
    }
    const pieces = {};
    for (const node2 of nodes) {
      const piece = parsePieceToken(node2);
      if (!piece) continue;
      const square = squareFromNode(node2, board);
      if (square) pieces[square] = piece;
    }
    return pieces;
  }
  function findBoard() {
    const matches = deepQueryAll(document, `${BOARD_SELECTOR}, ${PIECE_SELECTOR}`);
    const candidates = new Set(matches.filter((element) => element.matches?.(BOARD_SELECTOR)));
    const groups = /* @__PURE__ */ new Set();
    for (const candidate of candidates) {
      const layout = chessboardLayout(candidate);
      groups.add(layout || candidate);
    }
    for (const piece of matches.filter((element) => element.matches?.(PIECE_SELECTOR))) {
      let ancestor = piece;
      for (let depth = 0; ancestor && depth < 7; depth += 1, ancestor = composedParent(ancestor)) {
        const layout = chessboardLayout(ancestor);
        if (layout) {
          groups.add(layout);
          break;
        }
        if (ancestor.matches?.(BOARD_SELECTOR)) groups.add(ancestor);
      }
    }
    const scored = [];
    const visitedSurfaces = /* @__PURE__ */ new Set();
    for (const group of groups) {
      const layout = group.matches?.("#board-layout-chessboard, .board-layout-chessboard") ? group : chessboardLayout(group);
      const surface = boardSurfaceFor(group, layout);
      if (!surface || visitedSurfaces.has(surface)) continue;
      visitedSurfaces.add(surface);
      const rect = surface.getBoundingClientRect();
      const pieces = readBoardPieces(surface, layout || group);
      const pieceValues = Object.values(pieces);
      if (pieceValues.length < 2 || !pieceValues.includes("K") || !pieceValues.includes("k")) continue;
      const score = (surface.id === "board" ? 1e4 : 0) + Math.min(rect.width * rect.height / 1e4, 100);
      scored.push({ element: surface, pieces, area: rect.width * rect.height, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored[0] || null;
  }
  function isFlipped(board) {
    let current = board;
    for (let depth = 0; current && depth < 8; depth += 1, current = composedParent(current)) {
      const classes = String(current.className?.baseVal || current.className || "").toLowerCase();
      if (/\bflipped\b|orientation-black|board-black/.test(classes)) return true;
    }
    return false;
  }
  function bottomPlayerColor(board) {
    return isFlipped(board) ? "b" : "w";
  }
  function fenPlacement(pieces) {
    const ranks = [];
    for (let rank2 = 8; rank2 >= 1; rank2 -= 1) {
      let row = "";
      let empty = 0;
      for (const file2 of FILES) {
        const piece = pieces[`${file2}${rank2}`];
        if (!piece) {
          empty += 1;
          continue;
        }
        if (empty) row += empty;
        empty = 0;
        row += piece;
      }
      if (empty) row += empty;
      ranks.push(row);
    }
    return ranks.join("/");
  }
  function chessPiecesFromFen(fen) {
    try {
      const game = new Chess(fen);
      const pieces = {};
      game.board().forEach((row, rowIndex) => {
        row.forEach((piece, fileIndex) => {
          if (!piece) return;
          const square = `${FILES[fileIndex]}${8 - rowIndex}`;
          pieces[square] = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
        });
      });
      return pieces;
    } catch {
      return null;
    }
  }
  function readPositionFenFromPage(board, pieces) {
    const expected = positionSignature(pieces);
    let node2 = board;
    for (let depth = 0; node2 && depth < 9; depth += 1, node2 = composedParent(node2)) {
      for (const name of ["data-fen", "fen", "data-position", "position"]) {
        const value = node2.getAttribute?.(name);
        if (!value || value.length > 180) continue;
        const fen = value.trim();
        const fenPieces = chessPiecesFromFen(fen);
        if (fenPieces && positionSignature(fenPieces) === expected) return fen;
      }
    }
    return null;
  }
  function sideFromValue(value) {
    const normalized = String(value || "").trim().toLowerCase();
    if (/^(?:w|white|light)$/.test(normalized)) return "w";
    if (/^(?:b|black|dark)$/.test(normalized)) return "b";
    return null;
  }
  function sideFromTurnText(text) {
    const match = String(text || "").match(/\b(white|black)(?:['’]s)?\s+(?:to\s+move|to\s+play|moves?|turn)\b|\b(?:turn|move)\s*[:—-]\s*(white|black)\b/i);
    const side = match?.[1] || match?.[2];
    return side ? side.toLowerCase() === "white" ? "w" : "b" : null;
  }
  function activeClockColor(board) {
    const selector = '[class*="turn"], [class*="clock"], [data-turn], [aria-current="true"]';
    const nodes = deepQueryAll(document, selector).slice(0, 500);
    for (const node2 of nodes) {
      const classes = String(node2.className?.baseVal || node2.className || "").toLowerCase();
      const dataTurn = node2.getAttribute("data-turn");
      const active = /clock-player-turn|player-turn|to-move|active-clock|turn-active/.test(classes) || dataTurn === "active" || Boolean(sideFromValue(dataTurn)) || node2.getAttribute("aria-current") === "true";
      if (!active) continue;
      const directTurn = sideFromValue(dataTurn);
      if (directTurn) return directTurn;
      let scope = node2;
      for (let depth = 0; scope && depth < 6; depth += 1, scope = composedParent(scope)) {
        const context = `${scope.getAttribute?.("data-color") || ""} ${scope.getAttribute?.("data-side") || ""} ${scope.getAttribute?.("data-player-color") || ""} ${scope.className?.baseVal || scope.className || ""}`.toLowerCase();
        if (/\bwhite\b|clock-white|player-white/.test(context)) return "w";
        if (/\bblack\b|clock-black|player-black/.test(context)) return "b";
        if (/player-bottom/.test(context)) return isFlipped(board) ? "b" : "w";
        if (/player-top/.test(context)) return isFlipped(board) ? "w" : "b";
      }
    }
    return null;
  }
  function detectTurn(board, pieces) {
    let node2 = board;
    for (let depth = 0; node2 && depth < 9; depth += 1, node2 = composedParent(node2)) {
      for (const name of ["data-turn", "data-to-move", "data-side-to-move", "side-to-move", "turn"]) {
        const side = sideFromValue(node2.getAttribute?.(name));
        if (side) return side;
      }
    }
    const clockColor = activeClockColor(board);
    if (clockColor) return clockColor;
    const statusNodes = deepQueryAll(document, '[aria-live], [role="status"], [aria-label], [class*="turn"], [data-turn], [data-to-move], [data-side-to-move]').slice(0, 300);
    for (const status of statusNodes) {
      const attributeSide = sideFromValue(status.getAttribute?.("data-turn") || status.getAttribute?.("data-to-move") || status.getAttribute?.("data-side-to-move"));
      if (attributeSide) return attributeSide;
      const side = sideFromTurnText(`${status.getAttribute?.("aria-label") || ""} ${status.textContent || ""}`);
      if (side) return side;
    }
    const bodyTurn = sideFromTurnText(document.body?.innerText || "");
    if (bodyTurn) return bodyTurn;
    const plyNodes = deepQueryAll(document, "[data-ply]");
    const plyValues = Array.from(new Set(plyNodes.map((item) => Number(item.getAttribute("data-ply"))).filter((value) => Number.isInteger(value) && value >= 0)));
    if (plyValues.length) return plyValues.length % 2 ? "b" : "w";
    const moveNodes = deepQueryAll(document, ".move-text-component, .move-list-row, [data-san], [data-uci]");
    if (moveNodes.length) return moveTokensFromNodes(".move-text-component, .move-list-row, [data-san], [data-uci]").length % 2 ? "b" : "w";
    if (state.boardDetected && positionSignature(pieces) === positionSignature(state.pieces)) return state.turn;
    return "w";
  }
  function inferCastling(pieces) {
    let rights = "";
    if (pieces.e1 === "K") {
      if (pieces.h1 === "R") rights += "K";
      if (pieces.a1 === "R") rights += "Q";
    }
    if (pieces.e8 === "k") {
      if (pieces.h8 === "r") rights += "k";
      if (pieces.a8 === "r") rights += "q";
    }
    return rights || "-";
  }
  function guessFullmoveNumber() {
    if (state.boardDetected && Number(state.moveNumber) > 1) return Number(state.moveNumber);
    const sanPlyCount = moveTokensFromNodes(".move-text-component").length;
    if (sanPlyCount) return Math.max(1, Math.floor(sanPlyCount / 2) + 1);
    const plyValues = deepQueryAll(document, "[data-ply]").map((node2) => Number(node2.getAttribute("data-ply"))).filter(Number.isFinite);
    if (plyValues.length) return Math.max(1, Math.floor(Math.max(...plyValues) / 2) + 1);
    return 1;
  }
  function fallbackFen(board, pieces) {
    const turn = detectTurn(board, pieces);
    const fullmove = guessFullmoveNumber();
    const rights = fullmove <= 1 ? inferCastling(pieces) : "-";
    const fen = `${fenPlacement(pieces)} ${turn} ${rights} - 0 ${fullmove}`;
    try {
      new Chess(fen);
      return fen;
    } catch {
      return `${fenPlacement(pieces)} ${turn} - - 0 ${fullmove}`;
    }
  }
  function moveTokensFromNodes(selector) {
    const nodes = deepQueryAll(document, selector).slice(0, 500);
    const tokens = [];
    for (const node2 of nodes) {
      const uci = node2.getAttribute("data-uci") || node2.getAttribute("data-move-uci");
      if (/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(uci || "")) {
        tokens.push({ uci: uci.toLowerCase() });
        continue;
      }
      const text = node2.getAttribute("data-san") || node2.getAttribute("data-notation") || node2.textContent || "";
      const cleaned = text.replace(/\u00a0/g, " ").replace(/\b(?:1-0|0-1|1\/2-1\/2|\*)\b/g, " ").replace(/\d+\.(?:\.\.)?/g, " ");
      for (const raw of cleaned.split(/[\s,]+/)) {
        const san = raw.replace(/^[.\d]+/, "").replace(/[!?]+$/g, "");
        if (/^(?:O-O(?:-O)?|0-0(?:-0)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h][1-8](?:=[QRBN])?[+#]?)$/i.test(san)) {
          tokens.push({ san });
        }
      }
    }
    return tokens;
  }
  function restoreGameFromHistory(targetSignature) {
    const selectors = ["[data-uci]", "[data-san]", ".move-text-component", ".move-list-row"];
    const seenSequences = /* @__PURE__ */ new Set();
    for (const selector of selectors) {
      const tokens = moveTokensFromNodes(selector);
      if (!tokens.length) continue;
      const sequenceKey = tokens.map((token) => token.uci || token.san).join(" ");
      if (seenSequences.has(sequenceKey)) continue;
      seenSequences.add(sequenceKey);
      const game = new Chess();
      let lastStep = null;
      for (const token of tokens) {
        const beforeFen = game.fen();
        try {
          const move = token.uci ? game.move({ from: token.uci.slice(0, 2), to: token.uci.slice(2, 4), ...token.uci[4] ? { promotion: token.uci[4] } : {} }) : game.move(token.san, { strict: false });
          lastStep = { beforeFen, move };
        } catch {
          break;
        }
      }
      if (game.history().length && chessSignature(game) === targetSignature) {
        return { game, lastStep };
      }
    }
    return null;
  }
  function findMovePath(baseGame, targetSignature, maxPlies = 2) {
    let frontier = [{ game: new Chess(baseGame.fen()), path: [] }];
    for (let ply = 1; ply <= maxPlies; ply += 1) {
      const nextFrontier = [];
      for (const entry of frontier) {
        let legalMoves;
        try {
          legalMoves = entry.game.moves({ verbose: true });
        } catch {
          continue;
        }
        for (const candidate of legalMoves) {
          const beforeFen = entry.game.fen();
          const nextGame = new Chess(beforeFen);
          let played;
          try {
            played = nextGame.move({
              from: candidate.from,
              to: candidate.to,
              ...candidate.promotion ? { promotion: candidate.promotion } : {}
            });
          } catch {
            continue;
          }
          const path = [...entry.path, { beforeFen, move: played }];
          if (chessSignature(nextGame) === targetSignature) {
            return { game: nextGame, path };
          }
          if (ply < maxPlies) nextFrontier.push({ game: nextGame, path });
        }
      }
      frontier = nextFrontier;
    }
    return null;
  }
  function formatPhase(pieces, moveNumber) {
    const pieceCount = Object.keys(pieces).length;
    const queens = Object.values(pieces).filter((piece) => piece.toLowerCase() === "q").length;
    if (pieceCount <= 12 || queens === 0) return "Endgame";
    if (moveNumber <= 8) return "Opening";
    return "Middlegame";
  }
  function routeIsGame() {
    return /\/(game\/(live|daily)|play\/(online|computer)|live)(\/|$)/i.test(location.pathname);
  }
  function isRestrictedLiveGame() {
    return /\/(game\/(live|daily)|play\/online|live)(\/|$)/i.test(location.pathname);
  }
  function buildPosition(board, pieces, signature) {
    const pageFen = readPositionFenFromPage(board, pieces);
    let pageGame = null;
    if (pageFen) {
      try {
        pageGame = new Chess(pageFen);
      } catch {
        pageGame = null;
      }
    }
    if (signature === START_SIGNATURE && (!trackerKnown || chessSignature(trackedGame) !== START_SIGNATURE)) {
      const initialFen = pageFen || fallbackFen(board, pieces);
      try {
        trackedGame = new Chess(initialFen);
      } catch {
        trackedGame = new Chess();
      }
      trackerKnown = true;
      state.lastMove = null;
      state.brilliant = { status: "waiting" };
    }
    let newMove = null;
    if (!trackerKnown && signature !== START_SIGNATURE) {
      const restored = restoreGameFromHistory(signature);
      if (restored) {
        trackedGame = restored.game;
        trackerKnown = true;
        newMove = restored.lastStep;
      } else if (pageGame) {
        trackedGame = pageGame;
        trackerKnown = true;
      }
    }
    if (trackerKnown && signature !== chessSignature(trackedGame)) {
      const found = findMovePath(trackedGame, signature, 2);
      if (found) {
        trackedGame = found.game;
        const lastStep = found.path[found.path.length - 1];
        newMove = { beforeFen: lastStep.beforeFen, move: lastStep.move, plies: found.path.length };
      } else if (pageGame) {
        trackedGame = pageGame;
      } else {
        trackerKnown = false;
      }
    }
    if (pageGame && signature === chessSignature(trackedGame) && pageGame.fen() !== trackedGame.fen()) {
      trackedGame = pageGame;
    } else if (!pageGame && trackerKnown && signature === chessSignature(trackedGame)) {
      const hintedGame = new Chess(fallbackFen(board, pieces));
      if (hintedGame.turn() !== trackedGame.turn()) trackedGame = hintedGame;
    }
    let fen = pageFen;
    if (trackerKnown && chessSignature(trackedGame) === signature) fen = pageFen || trackedGame.fen();
    if (!fen) fen = fallbackFen(board, pieces);
    let positionGame;
    try {
      positionGame = new Chess(fen);
    } catch {
      fen = fallbackFen(board, pieces);
      positionGame = new Chess(fen);
    }
    if (newMove) {
      const move = newMove.move;
      state.lastMove = {
        san: move.san,
        uci: `${move.from}${move.to}${move.promotion || ""}`,
        from: move.from,
        to: move.to,
        piece: move.piece,
        captured: move.captured || null
      };
      const likelySacrifice = isSacrificeCandidate(move, positionGame);
      state.brilliant = likelySacrifice ? { status: "checking", moveSan: move.san, uci: state.lastMove.uci } : { status: "no-candidate", moveSan: move.san };
      pendingSacrificeCheck = likelySacrifice ? { fen: newMove.beforeFen, moveUci: state.lastMove.uci, moveSan: move.san } : null;
    }
    const fullmove = Number(fen.split(/\s+/)[5]) || 1;
    return {
      fen,
      pieces,
      turn: positionGame.turn(),
      moveNumber: fullmove,
      phase: formatPhase(pieces, fullmove),
      lastMove: state.lastMove,
      newMove
    };
  }
  function isSacrificeCandidate(move, afterGame) {
    if (move.captured) return false;
    const movedValue = PIECE_VALUES[move.piece] || 0;
    const opponentReplies = afterGame.moves({ verbose: true });
    return opponentReplies.some((reply) => reply.to === move.to && reply.captured && (PIECE_VALUES[reply.captured] || 0) <= movedValue);
  }
  function cleanUci(value) {
    const match = String(value || "").match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/i);
    if (!match) return null;
    return { from: match[1].toLowerCase(), to: match[2].toLowerCase(), promotion: match[3]?.toLowerCase() || null };
  }
  function uciToSan(fen, uci) {
    const parsed = cleanUci(uci);
    if (!parsed) return null;
    try {
      const game = new Chess(fen);
      return game.move({ from: parsed.from, to: parsed.to, ...parsed.promotion ? { promotion: parsed.promotion } : {} });
    } catch {
      return null;
    }
  }
  function requestAnalysis(fen, depth, purpose, metadata = {}) {
    const requestId = `${purpose}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    requests.set(requestId, { purpose, fen, metadata });
    state.engineStatus = "loading";
    chrome.runtime.sendMessage({ type: "ca:analyze", requestId, fen, depth }).catch(() => {
      state.engineStatus = "error";
      publishState();
    });
    return requestId;
  }
  var requests = /* @__PURE__ */ new Map();
  function analyzeCurrentPosition(fen) {
    currentRequestId = null;
    state.bestMove = null;
    state.pv = [];
    state.scoreType = null;
    state.score = null;
    state.depth = 0;
    clearArrow();
    if (!state.hintsAllowed || isRestrictedLiveGame()) {
      state.hintsAllowed = false;
      pendingSacrificeCheck = null;
      state.engineStatus = "paused";
      state.practiceResult = null;
      return;
    }
    if (!fen) return;
    const requestId = `position-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    currentRequestId = requestId;
    requests.set(requestId, { purpose: "position", fen, metadata: {} });
    state.engineStatus = "loading";
    chrome.runtime.sendMessage({ type: "ca:analyze", requestId, fen, depth: settings.depth }).catch(() => {
      state.engineStatus = "error";
      publishState();
    });
  }
  function handleEngineProgress(message) {
    if (message.requestId !== currentRequestId || !state.hintsAllowed || isRestrictedLiveGame()) return;
    const request = requests.get(message.requestId);
    if (!request || request.purpose !== "position") return;
    const move = uciToSan(request.fen, message.bestMove);
    if (!move) return;
    state.bestMove = {
      san: move.san,
      uci: `${move.from}${move.to}${move.promotion || ""}`,
      from: move.from,
      to: move.to,
      promotion: move.promotion || null
    };
    state.pv = Array.isArray(message.pv) ? message.pv : [];
    state.scoreType = message.scoreType || null;
    state.score = typeof message.score === "number" ? message.score : null;
    state.depth = Number(message.depth) || 0;
    state.engineStatus = "loading";
    updateArrow();
    publishState();
  }
  function handleEngineResult(message) {
    const request = requests.get(message.requestId);
    requests.delete(message.requestId);
    if (!request) return;
    if (request.purpose === "position") {
      if (message.requestId !== currentRequestId) return;
      if (isRestrictedLiveGame()) {
        currentRequestId = null;
        state.hintsAllowed = false;
        state.bestMove = null;
        state.pv = [];
        state.scoreType = null;
        state.score = null;
        state.depth = 0;
        state.engineStatus = "paused";
        clearArrow();
        publishState();
        return;
      }
      const move = uciToSan(request.fen, message.bestMove);
      state.bestMove = move ? {
        san: move.san,
        uci: `${move.from}${move.to}${move.promotion || ""}`,
        from: move.from,
        to: move.to,
        promotion: move.promotion || null
      } : null;
      state.pv = Array.isArray(message.pv) ? message.pv : [];
      state.scoreType = message.scoreType || null;
      state.score = typeof message.score === "number" ? message.score : null;
      state.depth = Number(message.depth) || settings.depth;
      state.engineStatus = "ready";
      updateArrow();
      publishState();
      if (pendingSacrificeCheck) {
        const candidate = pendingSacrificeCheck;
        pendingSacrificeCheck = null;
        requestAnalysis(candidate.fen, Math.max(9, settings.depth - 2), "brilliant", candidate);
      }
      return;
    }
    if (request.purpose === "brilliant") {
      if (!state.hintsAllowed || isRestrictedLiveGame()) return;
      const candidate = request.metadata;
      const found = String(message.bestMove || "").toLowerCase() === String(candidate.moveUci || "").toLowerCase();
      state.brilliant = {
        status: found ? "found" : "not-found",
        moveSan: candidate.moveSan,
        uci: candidate.moveUci,
        depth: Number(message.depth) || 0,
        scoreType: message.scoreType || null,
        score: typeof message.score === "number" ? message.score : null
      };
      publishState();
      return;
    }
    if (request.purpose === "practice") {
      const candidate = request.metadata;
      if (message.requestId !== currentPracticeRequestId || !state.hintsAllowed || isRestrictedLiveGame() || candidate.positionFen !== state.fen) return;
      currentPracticeRequestId = null;
      const foundBest = String(candidate.moveUci || "").toLowerCase() === String(candidate.bestMoveUci || "").toLowerCase();
      const afterType = message.scoreType || null;
      const beforeType = candidate.beforeScoreType || null;
      let centipawnLoss = null;
      let grade = "Review the line";
      let detail = "The engine found a forcing line here; compare the top alternative before judging the move.";
      if (foundBest) {
        grade = "Best move";
        detail = "You found the local engine\u2019s top choice for this position.";
      } else if (beforeType !== "mate" && afterType !== "mate" && typeof candidate.beforeScore === "number" && typeof message.score === "number") {
        centipawnLoss = Math.max(0, Math.round(candidate.beforeScore + message.score));
        if (centipawnLoss <= 50) {
          grade = "Strong";
          detail = `Only about ${centipawnLoss} centipawns from the top line \u2014 a very strong choice.`;
        } else if (centipawnLoss <= 110) {
          grade = "Sound";
          detail = `A playable move, roughly ${centipawnLoss} centipawns below the engine\u2019s top line.`;
        } else if (centipawnLoss <= 200) {
          grade = "Inaccuracy";
          detail = `The position slips by about ${centipawnLoss} centipawns. Check the top alternative.`;
        } else if (centipawnLoss <= 350) {
          grade = "Mistake";
          detail = `This gives up about ${centipawnLoss} centipawns. The engine has a stronger continuation.`;
        } else {
          grade = "Blunder";
          detail = `The engine sees a large swing of about ${centipawnLoss} centipawns. Review the alternative.`;
        }
      }
      state.practiceResult = {
        status: "complete",
        moveSan: candidate.moveSan,
        moveUci: candidate.moveUci,
        grade,
        detail,
        centipawnLoss,
        bestMoveSan: candidate.bestMoveSan || null,
        bestMoveUci: candidate.bestMoveUci || null,
        depth: Number(message.depth) || settings.depth,
        pv: Array.isArray(message.pv) ? message.pv : []
      };
      state.engineStatus = "ready";
      publishState();
    }
  }
  function handleEngineError(message) {
    const request = message.requestId ? requests.get(message.requestId) : null;
    if (message.requestId) requests.delete(message.requestId);
    if (request?.purpose === "brilliant") {
      if (!state.hintsAllowed || isRestrictedLiveGame()) return;
      state.brilliant = {
        status: "not-found",
        moveSan: request.metadata.moveSan,
        uci: request.metadata.moveUci
      };
      if (state.bestMove) state.engineStatus = "ready";
      publishState();
      return;
    }
    if (request?.purpose === "practice") {
      if (message.requestId !== currentPracticeRequestId || request.metadata.positionFen !== state.fen || !state.hintsAllowed || isRestrictedLiveGame()) return;
      currentPracticeRequestId = null;
      state.practiceResult = {
        status: "error",
        moveSan: request.metadata.moveSan,
        message: message.message || "Could not evaluate that move."
      };
      if (state.bestMove) state.engineStatus = "ready";
      publishState();
      return;
    }
    if (message.requestId && message.requestId !== currentRequestId) return;
    state.engineStatus = "error";
    state.engineMessage = message.message || "The local engine could not start.";
    publishState();
  }
  function ensureOverlay(board) {
    if (boardElement === board && overlayHost?.isConnected) return;
    overlayHost?.remove();
    boardElement = board;
    const position = getComputedStyle(board).position;
    if (position === "static") board.style.position = "relative";
    overlayHost = document.createElement("div");
    overlayHost.setAttribute("aria-hidden", "true");
    overlayHost.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;overflow:hidden;";
    const shadow = overlayHost.attachShadow({ mode: "open" });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 1000 1000");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.style.cssText = "display:block;width:100%;height:100%;overflow:visible;";
    const fromCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    fromCircle.setAttribute("data-role", "origin");
    fromCircle.setAttribute("r", "34");
    fromCircle.setAttribute("fill", "#27bd78");
    fromCircle.setAttribute("fill-opacity", "0.24");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("data-role", "arrow");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "#27bd78");
    path.setAttribute("stroke-width", "12");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("opacity", "0.92");
    const arrowhead = document.createElementNS("http://www.w3.org/2000/svg", "path");
    arrowhead.setAttribute("data-role", "arrowhead");
    arrowhead.setAttribute("fill", "#27bd78");
    arrowhead.setAttribute("opacity", "0.98");
    svg.append(fromCircle, path, arrowhead);
    shadow.append(svg);
    (board.shadowRoot || board).append(overlayHost);
    overlaySvg = svg;
  }
  function squareCenter(square, flipped) {
    const file2 = FILES.indexOf(square?.[0]);
    const rank2 = Number(square?.[1]);
    if (file2 < 0 || rank2 < 1 || rank2 > 8) return null;
    const xIndex = flipped ? 7 - file2 : file2;
    const yIndex = flipped ? rank2 - 1 : 8 - rank2;
    return { x: (xIndex + 0.5) * 125, y: (yIndex + 0.5) * 125 };
  }
  function updateArrow() {
    if (!boardElement || !state.arrowsEnabled || !state.hintsAllowed || isRestrictedLiveGame() || practiceModeActive || state.turn !== bottomPlayerColor(boardElement) || !state.bestMove) {
      clearArrow();
      return;
    }
    ensureOverlay(boardElement);
    if (!overlaySvg) return;
    const from = squareCenter(state.bestMove.from, isFlipped(boardElement));
    const to = squareCenter(state.bestMove.to, isFlipped(boardElement));
    if (!from || !to) return clearArrow();
    const origin = overlaySvg.querySelector('[data-role="origin"]');
    const path = overlaySvg.querySelector('[data-role="arrow"]');
    const arrowhead = overlaySvg.querySelector('[data-role="arrowhead"]');
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return clearArrow();
    const unitX = dx / distance;
    const unitY = dy / distance;
    const perpendicularX = -unitY;
    const perpendicularY = unitX;
    const headLength = Math.min(54, distance * 0.35);
    const headWidth = headLength * 0.9;
    const baseX = to.x - unitX * headLength;
    const baseY = to.y - unitY * headLength;
    const leftX = baseX + perpendicularX * headWidth / 2;
    const leftY = baseY + perpendicularY * headWidth / 2;
    const rightX = baseX - perpendicularX * headWidth / 2;
    const rightY = baseY - perpendicularY * headWidth / 2;
    origin.setAttribute("cx", String(from.x));
    origin.setAttribute("cy", String(from.y));
    path.setAttribute("d", `M ${from.x} ${from.y} L ${baseX} ${baseY}`);
    arrowhead.setAttribute("d", `M ${to.x} ${to.y} L ${leftX} ${leftY} L ${rightX} ${rightY} Z`);
    overlayHost.style.display = "block";
  }
  function clearArrow() {
    if (overlayHost) overlayHost.style.display = "none";
  }
  function publicState() {
    const restrictedLiveGame = isRestrictedLiveGame();
    const playerColor = boardElement ? bottomPlayerColor(boardElement) : state.playerColor;
    const waitingForMyTurn = state.boardDetected && state.turn !== playerColor;
    const hideMoveHints = restrictedLiveGame || waitingForMyTurn;
    return {
      boardDetected: state.boardDetected,
      gameDetected: state.gameDetected || restrictedLiveGame,
      hintsAllowed: !restrictedLiveGame && state.hintsAllowed,
      url: location.href,
      turn: state.turn,
      playerColor,
      moveNumber: state.moveNumber,
      phase: state.phase,
      fen: state.fen,
      pieces: state.pieces,
      bestMove: hideMoveHints ? null : state.bestMove,
      pv: hideMoveHints ? [] : state.pv,
      scoreType: hideMoveHints ? null : state.scoreType,
      score: hideMoveHints ? null : state.score,
      depth: hideMoveHints ? 0 : state.depth,
      engineStatus: restrictedLiveGame ? "paused" : waitingForMyTurn ? "waiting-turn" : state.engineStatus,
      engineMessage: restrictedLiveGame || waitingForMyTurn ? null : state.engineMessage || null,
      arrowsEnabled: settings.arrowsEnabled,
      lastMove: state.lastMove,
      brilliant: restrictedLiveGame ? { status: "waiting" } : state.brilliant,
      practiceResult: restrictedLiveGame ? null : state.practiceResult
    };
  }
  function publishState() {
    const message = { type: "ca:state-update", state: publicState() };
    chrome.runtime.sendMessage(message).catch(() => {
    });
  }
  var scanTimer = null;
  function scheduleScan(delay = 75) {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scanBoard, delay);
  }
  function startPracticeReview(message, sendResponse) {
    if (!state.boardDetected || !state.hintsAllowed || isRestrictedLiveGame()) {
      sendResponse({ accepted: false, reason: "Move Lab is available on study and practice boards, not live games." });
      return;
    }
    if (message.fen !== state.fen) {
      sendResponse({ accepted: false, reason: "The board changed. Please select your move again." });
      return;
    }
    if (state.engineStatus !== "ready" || !state.bestMove || typeof state.score !== "number") {
      sendResponse({ accepted: false, reason: "Wait for the position analysis to finish first." });
      return;
    }
    const parsed = cleanUci(message.moveUci);
    if (!parsed) {
      sendResponse({ accepted: false, reason: "That move could not be read." });
      return;
    }
    let game;
    let move;
    try {
      game = new Chess(state.fen);
      move = game.move({ from: parsed.from, to: parsed.to, ...parsed.promotion ? { promotion: parsed.promotion } : {} });
    } catch {
      sendResponse({ accepted: false, reason: "That is not a legal move in this position." });
      return;
    }
    if (!move) {
      sendResponse({ accepted: false, reason: "That is not a legal move in this position." });
      return;
    }
    const moveUci = `${move.from}${move.to}${move.promotion || ""}`;
    const metadata = {
      positionFen: state.fen,
      moveUci,
      moveSan: move.san,
      bestMoveUci: state.bestMove.uci,
      bestMoveSan: state.bestMove.san,
      beforeScore: state.score,
      beforeScoreType: state.scoreType
    };
    state.practiceResult = { status: "checking", moveSan: move.san };
    currentPracticeRequestId = requestAnalysis(game.fen(), settings.depth, "practice", metadata);
    publishState();
    sendResponse({ accepted: true, moveSan: move.san });
  }
  function scanBoard() {
    let previousPathname = null;
    try {
      previousPathname = new URL(state.url).pathname;
    } catch {
      previousPathname = null;
    }
    const routeChanged = Boolean(previousPathname && previousPathname !== location.pathname);
    if (routeChanged) {
      trackerKnown = false;
      trackedGame = new Chess();
      state.boardDetected = false;
      state.gameDetected = false;
      state.turn = "w";
      state.playerColor = "w";
      state.moveNumber = 1;
      state.phase = "Waiting for a board";
      state.fen = new Chess().fen();
      state.pieces = {};
      state.bestMove = null;
      state.pv = [];
      state.scoreType = null;
      state.score = null;
      state.depth = 0;
      state.engineStatus = "idle";
      state.lastMove = null;
      state.brilliant = { status: "waiting" };
      state.practiceResult = null;
      currentRequestId = null;
      currentPracticeRequestId = null;
      pendingSacrificeCheck = null;
      clearArrow();
      observedPathname = location.pathname;
    }
    const found = findBoard();
    if (!found) {
      const wasDetected = state.boardDetected;
      const wasAllowed = state.hintsAllowed;
      state.boardDetected = false;
      state.gameDetected = false;
      state.hintsAllowed = !isRestrictedLiveGame();
      state.url = location.href;
      state.turn = "w";
      state.playerColor = "w";
      state.moveNumber = 1;
      state.phase = "Waiting for a board";
      state.fen = new Chess().fen();
      state.pieces = {};
      state.bestMove = null;
      state.pv = [];
      state.scoreType = null;
      state.score = null;
      state.depth = 0;
      state.practiceResult = null;
      state.engineStatus = "idle";
      practiceModeActive = false;
      currentPracticeRequestId = null;
      currentRequestId = null;
      pendingSacrificeCheck = null;
      boardElement = null;
      clearArrow();
      if (wasDetected || routeChanged || wasAllowed !== state.hintsAllowed) publishState();
      return;
    }
    const board = found.element;
    const pieces = found.pieces;
    const signature = positionSignature(pieces);
    const sameBoard = state.boardDetected && state.fen && signature === positionSignature(state.pieces);
    const previousHintsAllowed = state.hintsAllowed;
    const previousPlayerColor = state.playerColor;
    const previousUrl = state.url;
    const position = buildPosition(board, pieces, signature);
    const fenChanged = position.fen !== state.fen;
    state.boardDetected = true;
    state.gameDetected = routeIsGame();
    state.hintsAllowed = !isRestrictedLiveGame();
    state.url = location.href;
    state.turn = position.turn;
    state.playerColor = bottomPlayerColor(board);
    state.moveNumber = position.moveNumber;
    state.phase = position.phase;
    state.fen = position.fen;
    state.pieces = pieces;
    state.lastMove = position.lastMove;
    if (fenChanged) {
      currentPracticeRequestId = null;
      state.practiceResult = null;
    }
    ensureOverlay(board);
    if (!state.hintsAllowed) {
      currentRequestId = null;
      currentPracticeRequestId = null;
      pendingSacrificeCheck = null;
      practiceModeActive = false;
      state.bestMove = null;
      state.pv = [];
      state.scoreType = null;
      state.score = null;
      state.depth = 0;
      state.engineStatus = "paused";
      state.practiceResult = null;
      state.brilliant = { status: "waiting" };
      clearArrow();
    } else if (fenChanged || !sameBoard || state.engineStatus === "idle" || state.engineStatus === "paused") {
      analyzeCurrentPosition(position.fen);
    } else {
      updateArrow();
    }
    if (fenChanged || !sameBoard || previousHintsAllowed !== state.hintsAllowed || previousPlayerColor !== state.playerColor || previousUrl !== state.url) publishState();
  }
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "ca:get-state") {
      sendResponse(publicState());
      return false;
    }
    if (message?.type === "ca:practice-mode") {
      if (!state.hintsAllowed || isRestrictedLiveGame()) {
        practiceModeActive = false;
        clearArrow();
        sendResponse({ ok: false, reason: "Move Lab is paused during live games." });
        return false;
      }
      practiceModeActive = Boolean(message.enabled);
      if (practiceModeActive) clearArrow();
      else updateArrow();
      publishState();
      sendResponse({ ok: true });
      return false;
    }
    if (message?.type === "ca:practice-check") {
      startPracticeReview(message, sendResponse);
      return false;
    }
    if (message?.type === "ca:practice-reset") {
      if (state.hintsAllowed) {
        currentPracticeRequestId = null;
        state.practiceResult = null;
        publishState();
      }
      sendResponse({ ok: true });
      return false;
    }
    if (message?.type === "ca:settings-update") {
      const previousDepth = settings.depth;
      settings = {
        arrowsEnabled: Boolean(message.settings?.arrowsEnabled),
        depth: Math.max(8, Math.min(18, Number(message.settings?.depth) || DEFAULT_SETTINGS.depth))
      };
      state.arrowsEnabled = settings.arrowsEnabled;
      if (state.boardDetected && settings.depth !== previousDepth) {
        analyzeCurrentPosition(state.fen);
      } else {
        updateArrow();
        publishState();
      }
      sendResponse({ ok: true });
      return false;
    }
    if (message?.type === "ca:engine-progress") {
      handleEngineProgress(message);
      return false;
    }
    if (message?.type === "ca:engine-result") {
      handleEngineResult(message);
      return false;
    }
    if (message?.type === "ca:engine-error") {
      handleEngineError(message);
      return false;
    }
    return false;
  });
  chrome.storage.local.get(DEFAULT_SETTINGS, (stored) => {
    settings = {
      arrowsEnabled: stored.arrowsEnabled !== false,
      depth: Math.max(8, Math.min(18, Number(stored.depth) || DEFAULT_SETTINGS.depth))
    };
    state.arrowsEnabled = settings.arrowsEnabled;
    const observer = new MutationObserver((mutations) => {
      if (mutations.some((mutation) => mutation.type === "attributes" || mutation.type === "characterData" || mutation.addedNodes.length || mutation.removedNodes.length)) {
        scheduleScan();
      }
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "data-piece", "data-square", "data-fen", "fen", "data-position", "position", "data-turn", "data-to-move", "data-side-to-move", "data-ply", "data-san", "aria-label", "aria-current"]
    });
    window.addEventListener("popstate", () => scheduleScan(75));
    window.addEventListener("hashchange", () => scheduleScan(75));
    window.setInterval(() => {
      if (location.pathname !== observedPathname) {
        observedPathname = location.pathname;
        scheduleScan(0);
      }
    }, 500);
    scanBoard();
  });
})();
