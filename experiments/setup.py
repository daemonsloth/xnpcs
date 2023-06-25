import os

def _clearScreen():
  # can add more options for other OSes, if required
  os.system("clear")

def _waitForUserInput():
  print("----------------------------------------")
  os.system('pause "Press any key to go back to main menu..."')
  mainPrompt()

def startInstances():
  _clearScreen()
  # add checks whether two instances are already open

  print("Attempting to start instances..")
  os.system('''ganache-cli 
              --database.dbPath ./node0/ 
              --wallet.mnemonic "obey brick garage helmet chair innocent crowd upon kidney thought steak office" 
              -p 7545 
              -b 15
              --miner.difficulty 1
              -k petersburg
              -D >>instances''')
  os.system('''ganache-cli 
              --database.dbPath ./node1/ 
              --wallet.mnemonic "tobacco robust clown grace secret ethics list protect sign cross unable aware" 
              -p 6545 
              -b 15
              --miner.difficulty 1
              -k petersburg
              -D >>instances''')
  displayInstances()

def stopInstances():
  _clearScreen()
  instancesListFile = open('instances', 'r')
  lines = instancesListFile.readlines()
  
  for line in lines:
    instanceName = line.strip()
    os.system("ganache-cli instances stop "+instanceName)
  os.system("truncate -s 0 instances")
  _waitForUserInput()

def displayInstances():
  _clearScreen()
  os.system("ganache-cli instances list")
  _waitForUserInput()

def mainPrompt():
  os.system("clear")
  print("Choose any one of these options:")
  print("[1] Start Instances")
  print("[2] Stop Instances")
  print("[3] Display Instances")
  print("[*] Exit")
  userInput = input("Enter an option: ")
  if(userInput == "1"):
    startInstances()
  elif(userInput == "2"):
    stopInstances()
  elif(userInput == "3"):
    displayInstances()
  else:
    exit()

if __name__ == "__main__":
  mainPrompt()