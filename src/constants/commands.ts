import type { CaseCommand } from "@/context/AppContext";
import type { CommandType } from "@/lib/game-client";
import { Colors } from "./theme";

type GMCommand = {
  task: string;
  icon: string;
  number: number;
  color: string;
  command: CommandType;
};

export const COMMANDS: GMCommand[] = [
  {
    task: "launch",
    icon: "🔍",
    number: 1,
    color: Colors.primary,
    command: "case.launch",
  },
  {
    task: "read",
    icon: "✉️",
    number: 2,
    color: Colors.primary,
    command: "case.read",
  },
  {
    task: "navigate",
    icon: "🚨",
    number: 3,
    color: Colors.orange,
    command: "case.forcePrevention",
  },
  {
    task: "fill",
    icon: "⌨️",
    number: 4,
    color: Colors.yellow,
    command: "syncCode.fill",
  },
  {
    task: "comunicate",
    icon: "🎤",
    number: 5,
    color: Colors.purple,
    command: "case.convince",
  },
  {
    task: "validate",
    icon: "✅",
    number: 6,
    color: Colors.green,
    command: "case.validate",
  },
];

export const isCaseCommand = (type: CommandType): type is CaseCommand =>
  type !== "syncCode.fill" && type !== "case.launch";
